import "server-only";
import { type Account, type Provider, providers } from "../contract";
import { cancelLogin, loginState } from "./login";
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

function describe(provider: Provider, isReady: boolean): Account {
  const account = { provider, label: null, hint: null };
  if (isReady)
    return { ...account, status: "connected", label: "ChatGPT plan" };
  const { isPending, hasFailed } = loginState();
  if (isPending) return { ...account, status: "pending" };
  const hint = hasFailed
    ? "Sign-in did not finish. If ChatGPT refused the code, turn on device code sign-in in ChatGPT's security settings, then try again."
    : "Sign in with your ChatGPT plan.";
  return { ...account, status: "signed_out", hint };
}

export async function listAccounts(): Promise<Account[]> {
  const statuses = await readStatuses();
  return providers.map((provider) =>
    statuses
      ? describe(provider, statuses.get(provider) === "ok")
      : {
          provider,
          status: "unavailable",
          label: null,
          hint: "Moku could not run Tirion. Install it on the computer that runs Moku.",
        },
  );
}

export async function signOut(provider: Provider) {
  cancelLogin();
  await ensureProfiles();
  const { ok } = await run("tirion", ["auth", "logout", provider]);
  if (!ok) throw new Error("tirion auth logout failed");
}
