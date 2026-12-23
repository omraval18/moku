import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { nightProvider } from "@/modules/accounts/contract";
import {
  ensureProfiles,
  listAccounts,
  tirionHome,
} from "@/modules/accounts/server";
import { storedSonar } from "@/modules/sonar/server";
import { createAgents } from "./agents";
import { announcing } from "./announce";
import { createClerk } from "./clerk";
import { readConfig } from "./config";
import { nightCrew } from "./crew";
import { keepGitHubToken } from "./github-token";
import { createJudge } from "./judge";
import { createLog } from "./runner/log";
import { runNight } from "./runner/night";
import { createStore } from "./runner/store";
import { createSonar, scannedSonar } from "./sonar";
import { createSteps } from "./steps";
import { cloneTarget, createFindJobs } from "./target";
import { createWorktrees } from "./worktrees";

/** Tells the service manager not to restart: a person has to look first. */
const needsPerson = 3;

function giveUp(message: string): never {
  console.error(message);
  process.exit(needsPerson);
}

function config() {
  try {
    return readConfig();
  } catch (error) {
    return giveUp((error as Error).message);
  }
}

/** Without a plan every agent would wait for its provider all night. */
async function connectedCrew(repo: string) {
  await ensureProfiles();
  const accounts = await listAccounts();
  const plan = accounts.find(({ provider }) => provider === nightProvider);
  if (plan?.status !== "connected") {
    giveUp(`ChatGPT is not connected. ${plan?.hint ?? ""}`);
  }
  return nightCrew(repo).catch((error) => giveUp(error.message));
}

/** The project from the settings, or one that Moku creates and scans itself. */
async function connectedSonar(repoDir: string) {
  const { SONAR_TOKEN, SONAR_PROJECT_KEY, SONAR_ORGANIZATION } = env;
  if (SONAR_TOKEN && SONAR_PROJECT_KEY && SONAR_ORGANIZATION) {
    return createSonar({
      projectKey: SONAR_PROJECT_KEY,
      organization: SONAR_ORGANIZATION,
      token: SONAR_TOKEN,
    });
  }
  const connection = await storedSonar();
  if (!connection) giveUp("Connect SonarQube in Settings first.");
  return scannedSonar(connection, env.MOKU_REPO, repoDir).catch((error) =>
    giveUp(error.message),
  );
}

const env = config();
const crew = await connectedCrew(env.MOKU_REPO);
await keepGitHubToken(env.MOKU_REPO).catch((error) =>
  giveUp(`No GitHub access. ${error.message}`),
);
const store = createStore();
const log = createLog(store.root);

// A restart before the end time carries on with the same night.
let night = await store.readNight();
const isSame = night?.repo === env.MOKU_REPO;
if (!night || !isSame || Date.parse(night.endsAt) <= Date.now()) {
  const now = Date.now();
  night = {
    repo: env.MOKU_REPO,
    startedAt: new Date(now).toISOString(),
    endsAt: new Date(now + env.MOKU_HOURS * 3_600_000).toISOString(),
  };
  await store.writeNight(night);
  await log.write(null, "engine", "started", `night on ${night.repo}`);
}

const repoDir = await cloneTarget(env);
const sonar = await connectedSonar(repoDir);
const worktrees = createWorktrees({
  repoDir,
  root: path.join(env.MOKU_WORK_DIR, "worktrees"),
});
const agents = createAgents({
  tirionHome: tirionHome(),
  crew,
  testCommand: env.MOKU_TEST_COMMAND,
});

const result = await runNight({
  store,
  log: announcing(log, store, night),
  steps: createSteps({
    agents,
    clerk: createClerk({ repo: env.MOKU_REPO, worktrees }),
    judge: createJudge(),
    sonar,
    worktrees,
  }),
  findJobs: createFindJobs(env.MOKU_REPO, repoDir, sonar),
  endsAt: new Date(night.endsAt),
  sleep: (ms) => sleep(ms),
});
if (result === "stopped") process.exitCode = needsPerson;
