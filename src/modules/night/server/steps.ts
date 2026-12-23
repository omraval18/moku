import "server-only";
import { setTimeout as sleep } from "node:timers/promises";
import type { NightJob } from "../contract";
import type {
  Agents,
  Clerk,
  Judge,
  Sonar,
  Step,
  Steps,
  Worktrees,
} from "../ports";
import { AgentError } from "./agents";

type Ports = {
  agents: Agents;
  clerk: Clerk;
  judge: Judge;
  sonar: Sonar;
  worktrees: Worktrees;
};

const maxRuleText = 6000;

/** GitHub and Sonar drop calls at times. That must not cost Fixer a try. */
async function persist<T>(call: () => Promise<T>): Promise<T> {
  for (const seconds of [10, 30]) {
    try {
      return await call();
    } catch {
      await sleep(seconds * 1000);
    }
  }
  return call();
}

const agentStep =
  (step: Step): Step =>
  (job) =>
    step(job).catch((error) => {
      if (!(error instanceof AgentError)) throw error;
      return { kind: error.outcome, reason: error.message };
    });

const proof = (job: NightJob) =>
  [
    `Moku fixed ${job.issues.length} SonarQube issue(s) in \`${job.file}\`.`,
    job.brief,
    "**Proof:** the repo's own checks pass, Reviewer approved the diff, and the quality gate is green on this commit.",
    `**Tries:** ${job.try}`,
    "Review and merge, or close this PR.",
  ].join("\n\n");

export function createSteps(ports: Ports): Steps {
  const { agents, clerk, judge, sonar, worktrees } = ports;

  return {
    brief: agentStep(async (job) => {
      const { file } = job;
      const open = await persist(() => sonar.openIssues());
      const issues = open.filter(({ key }) => job.issues.includes(key));
      if (!issues.length) {
        return { kind: "park", reason: `${file} has no open issue any more` };
      }
      const names = [...new Set(issues.map(({ rule }) => rule))];
      const texts = await persist(() =>
        Promise.all(names.map((name) => sonar.ruleText(name))),
      );
      const rules = texts.join("\n\n").slice(0, maxRuleText);
      const worktree = await persist(() => worktrees.prepare(job));

      const run = await agents.scout({ worktree, file, issues, rules });
      const changes = { brief: run.text, tokens: job.tokens + run.tokens };
      return run.risk === "high"
        ? { kind: "park", reason: `Scout rates ${file} high risk`, changes }
        : { kind: "done", changes };
    }),

    fix: agentStep(async (job) => {
      const worktree = await persist(() => worktrees.prepare(job));
      // Fixer has no network, so without this it cannot run the tests.
      await judge.install(worktree);
      const { session, tokens } = await agents.fix({
        worktree,
        file: job.file,
        brief: job.brief ?? "",
        lastError: job.lastError,
        session: job.fixerSession,
      });
      const changes = { fixerSession: session, tokens: job.tokens + tokens };
      return { kind: "done", changes };
    }),

    async judge(job) {
      const diff = await worktrees.diff(job);
      const reasons = await judge.check(job, worktrees.path(job), diff);
      return reasons.length
        ? { kind: "retry", reason: reasons.join("\n") }
        : { kind: "done" };
    },

    review: agentStep(async (job) => {
      const run = await agents.review({
        worktree: worktrees.path(job),
        brief: job.brief ?? "",
        diff: await worktrees.diff(job),
      });
      const changes = { tokens: job.tokens + run.tokens };
      return run.approved
        ? { kind: "done", changes }
        : { kind: "retry", reason: run.text, changes };
    }),

    async pr(job) {
      const changes = await persist(() => clerk.openPullRequest(job));
      return { kind: "done", changes };
    },

    async gate(job) {
      const { pr, sha, branch } = job;
      if (pr === null || sha === null) throw new Error("There is no PR yet");
      const gate = await persist(() => sonar.gate({ pr, sha, branch }));
      if (gate === "pending") {
        const reason = `The quality gate of #${pr} gave no answer in time`;
        return { kind: "park", reason };
      }
      if (gate === "failed") {
        const issues = await persist(() => sonar.pullRequestIssues(pr));
        const list = issues.map(
          (issue) =>
            `${issue.file}:${issue.line} ${issue.rule} ${issue.message}`,
        );
        const reason = ["The quality gate is red.", ...list].join("\n");
        return { kind: "retry", reason };
      }
      await persist(() => clerk.finish(job, proof(job)));
      return { kind: "done" };
    },
  };
}
