import "server-only";
import { type ChildProcess, spawn } from "node:child_process";
import { AppError } from "@/shared/server";
import type { DeviceLogin } from "../contract";
import { parseDeviceLogin } from "./parse";
import { ensureProfiles, tirionEnv, tirionHome } from "./tirion";

type Attempt = {
  result: Promise<DeviceLogin>;
  child?: ChildProcess;
  cancelled?: boolean;
};

// Dev reloads re-evaluate this module; the waiting process must outlive that.
const shared = globalThis as {
  mokuLogin?: { attempt?: Attempt; failed?: boolean };
};
shared.mokuLogin ??= {};
const state = shared.mokuLogin;

export const loginState = () => ({
  isPending: Boolean(state.attempt),
  hasFailed: Boolean(state.failed),
});

/** Starts the ChatGPT device sign-in, or returns the one already waiting. */
export function startLogin() {
  if (state.attempt) return state.attempt.result;
  state.failed = false;
  const attempt = {} as Attempt;
  state.attempt = attempt;
  attempt.result = waitForCode(attempt);
  return attempt.result;
}

export function cancelLogin() {
  if (state.attempt) {
    state.attempt.cancelled = true;
    state.attempt.child?.kill();
    state.attempt = undefined;
  }
  state.failed = false;
}

async function waitForCode(attempt: Attempt) {
  const settle = (hasFailed: boolean) => {
    if (state.attempt !== attempt) return;
    state.attempt = undefined;
    state.failed = hasFailed;
  };
  await ensureProfiles().catch((error) => {
    settle(true);
    throw error;
  });
  return new Promise<DeviceLogin>((resolve, reject) => {
    const fail = () =>
      reject(
        new AppError(
          "model_not_configured",
          "ChatGPT sign-in did not start. Check that Tirion is installed and that device code sign-in is on in ChatGPT's security settings.",
        ),
      );
    if (attempt.cancelled) return fail();
    const child = spawn(
      "tirion",
      ["auth", "login", "chatgpt", "--device", "--no-browser"],
      { env: tirionEnv(), cwd: tirionHome(), timeout: 16 * 60_000 },
    );
    attempt.child = child;
    const stop = () => child.kill();
    process.once("exit", stop);
    const giveUp = setTimeout(stop, 30_000);
    let output = "";
    const read = (chunk: Buffer) => {
      if (output.length > 20_000) return;
      output += chunk;
      const login = parseDeviceLogin(output);
      if (!login) return;
      clearTimeout(giveUp);
      const expiresAt = new Date(Date.now() + 15 * 60_000).toISOString();
      resolve({ ...login, expiresAt });
    };
    child.stdout.on("data", read);
    child.stderr.on("data", read);
    const end = (code: number | null) => {
      clearTimeout(giveUp);
      process.off("exit", stop);
      settle(code !== 0);
      fail();
    };
    child.on("error", () => end(null));
    child.on("close", end);
  });
}
