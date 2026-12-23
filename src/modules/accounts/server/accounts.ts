import "server-only";
import { AppError } from "@/shared/server";
import { type Account, type Provider, providers } from "../contract";
import { cancelLogin, loginState, startLogin } from "./login";
import { ensureProfiles, run } from "./tirion";

/** `null` when Tirion is missing or gives no readable answer. */
async function readStatuses() {
  await ensureProfiles();
  try {
    const { stdout } = await run("tirion", ["auth", "status", "--json"]);
    const rows: { profile: string | null; status: string }[] =
      JSON.parse(stdout).data.statuses;
    return new Map(rows.map((row) => [row.profile, row.status]));
  } catch {
    return null;
  }
}

const hasClaudeCode = () =>
  run("claude", ["--version"]).then(
    ({ ok }) => ok,
    () => false,
  );

async function describe(
  provider: Provider,
  isReady: boolean,
): Promise<Account> {
  const account = { provider, label: null, hint: null };
  if (isReady) {
    const label =
      provider === "chatgpt" ? "ChatGPT plan" : "Through Claude Code";
    return { ...account, status: "connected", label };
  }
  if (provider === "claude") {
    return (await hasClaudeCode())
      ? {
          ...account,
          status: "signed_out",
          hint: "Sign in on the computer that runs Moku with `claude auth login`.",
        }
      : {
          ...account,
          status: "unavailable",
          hint: "Install Claude Code on the computer that runs Moku, then run `claude auth login`.",
        };
  }
  const { isPending, hasFailed } = loginState();
  if (isPending) return { ...account, status: "pending" };
  const hint = hasFailed
    ? "Sign-in did not finish. If ChatGPT refused the code, turn on device code sign-in in ChatGPT's security settings, then try again."
    : "Sign in with your ChatGPT plan.";
  return { ...account, status: "signed_out", hint };
}

export async function listAccounts(): Promise<Account[]> {
  const statuses = await readStatuses();
  return Promise.all(
    providers.map((provider) =>
      statuses
        ? describe(provider, statuses.get(provider) === "ok")
        : {
            provider,
            status: "unavailable" as const,
            label: null,
            hint: "Moku could not run Tirion. Install it on the computer that runs Moku.",
          },
    ),
  );
}

export function connectAccount(provider: Provider) {
  if (provider === "claude") {
    throw new AppError(
      "invalid_request",
      "Claude signs in through Claude Code. Run `claude auth login`.",
    );
  }
  return startLogin();
}

export async function signOut(provider: Provider) {
  if (provider === "claude") {
    throw new AppError(
      "invalid_request",
      "Claude Code keeps its own sign-in. Run `claude auth logout`.",
    );
  }
  cancelLogin();
  await ensureProfiles();
  const { ok } = await run("tirion", ["auth", "logout", provider]);
  if (!ok) throw new Error("tirion auth logout failed");
}
