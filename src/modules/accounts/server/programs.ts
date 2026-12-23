import "server-only";
import type { Provider } from "../contract";
import { ensureGrokHome, grokEnv, grokHome, runGrok } from "./grok";
import { parseDeviceLogin, parseGrokModels, parseLinkLogin } from "./parse";
import { ensureProfiles, run, tirionEnv, tirionHome } from "./tirion";

type Program = {
  /** What to install when it is missing. */
  name: string;
  label: string;
  hint: string;
  failedHint: string;
  isSignedIn: () => Promise<boolean>;
  signOut: () => Promise<{ ok: boolean }>;
  login: {
    prepare: () => Promise<unknown>;
    command: [name: string, ...args: string[]];
    options: () => { env: NodeJS.ProcessEnv; cwd: string };
    /** Reads the sign-in page from the output, once it is complete. */
    parse: (output: string) => { url: string; code: string | null } | null;
  };
};

async function chatGptStatus() {
  await ensureProfiles();
  const { stdout } = await run("tirion", ["auth", "status", "--json"]);
  const rows: { profile: string | null; status: string }[] =
    JSON.parse(stdout).data.statuses;
  return rows.some((row) => row.profile === "chatgpt" && row.status === "ok");
}

async function grokStatus() {
  const { stdout } = await runGrok(["whoami", "--format", "json"]);
  return JSON.parse(stdout).isAuthenticated === true;
}

/** One entry per plan: the program that holds its sign-in, and how to use it. */
export const programs: Record<Provider, Program> = {
  chatgpt: {
    name: "Tirion",
    label: "ChatGPT plan",
    hint: "Sign in with your ChatGPT plan.",
    failedHint:
      "Sign-in did not finish. If ChatGPT refused the code, turn on device code sign-in in ChatGPT's security settings, then try again.",
    isSignedIn: chatGptStatus,
    signOut: async () => {
      await ensureProfiles();
      return run("tirion", ["auth", "logout", "chatgpt"]);
    },
    login: {
      prepare: ensureProfiles,
      command: [
        "tirion",
        "auth",
        "login",
        "chatgpt",
        "--device",
        "--no-browser",
      ],
      options: () => ({ env: tirionEnv(), cwd: tirionHome() }),
      parse: parseDeviceLogin,
    },
  },
  cursor: {
    name: "Grok Build",
    label: "Cursor plan",
    hint: "For testing in conversations. Sign in with your Cursor account. A SuperGrok plan works once it is linked to that account.",
    failedHint: "Sign-in did not finish. Try again.",
    isSignedIn: grokStatus,
    signOut: () => runGrok(["logout"]),
    login: {
      prepare: ensureGrokHome,
      command: ["grok", "login", "--device-auth"],
      options: () => ({ env: grokEnv(), cwd: grokHome() }),
      parse: parseLinkLogin,
    },
  },
};

/** The ids of the models the signed-in Cursor plan offers, its default first. */
export async function grokModelIds() {
  const { ok, stdout } = await runGrok(["models"]);
  return ok ? parseGrokModels(stdout) : [];
}
