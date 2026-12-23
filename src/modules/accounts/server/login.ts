import "server-only";
import { type ChildProcess, spawn } from "node:child_process";
import { AppError } from "@/shared/server";
import { type DeviceLogin, type Provider, planNames } from "../contract";
import { programs } from "./programs";

type Attempt = {
  result: Promise<DeviceLogin>;
  child?: ChildProcess;
  cancelled?: boolean;
};

// Dev reloads re-evaluate this module; the waiting process must outlive that.
type State = { attempt?: Attempt; failed?: boolean };
const shared = globalThis as { mokuLogins?: Partial<Record<Provider, State>> };
shared.mokuLogins ??= {};
const states = shared.mokuLogins;

function stateOf(provider: Provider): State {
  states[provider] ??= {};
  return states[provider];
}

export const loginState = (provider: Provider) => ({
  isPending: Boolean(stateOf(provider).attempt),
  hasFailed: Boolean(stateOf(provider).failed),
});

/** Starts the plan's sign-in, or returns the one already waiting. */
export function startLogin(provider: Provider) {
  const state = stateOf(provider);
  if (state.attempt) return state.attempt.result;
  state.failed = false;
  const attempt = {} as Attempt;
  state.attempt = attempt;
  attempt.result = waitForPage(provider, attempt);
  return attempt.result;
}

export function cancelLogin(provider: Provider) {
  const state = stateOf(provider);
  if (state.attempt) {
    state.attempt.cancelled = true;
    state.attempt.child?.kill();
    state.attempt = undefined;
  }
  state.failed = false;
}

async function waitForPage(provider: Provider, attempt: Attempt) {
  const state = stateOf(provider);
  const { name, login } = programs[provider];
  const settle = (hasFailed: boolean) => {
    if (state.attempt !== attempt) return;
    state.attempt = undefined;
    state.failed = hasFailed;
  };
  await login.prepare().catch((error) => {
    settle(true);
    throw error;
  });
  return new Promise<DeviceLogin>((resolve, reject) => {
    const fail = () =>
      reject(
        new AppError(
          "model_not_configured",
          `${planNames[provider]} sign-in did not start. Check that ${name} is installed.${provider === "chatgpt" ? " Device code sign-in must be on in ChatGPT's security settings." : ""}`,
        ),
      );
    if (attempt.cancelled) return fail();
    const [command, ...args] = login.command;
    const child = spawn(command, args, {
      ...login.options(),
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 16 * 60_000,
    });
    attempt.child = child;
    const stop = () => child.kill();
    process.once("exit", stop);
    const giveUp = setTimeout(stop, 30_000);
    let output = "";
    const read = (chunk: Buffer) => {
      if (output.length > 20_000) return;
      output += chunk;
      const page = login.parse(output);
      if (!page) return;
      clearTimeout(giveUp);
      const expiresAt = new Date(Date.now() + 15 * 60_000).toISOString();
      resolve({ ...page, expiresAt });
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
