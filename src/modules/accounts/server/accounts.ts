import "server-only";
import { type Account, type Provider, providers } from "../contract";
import { cancelLogin, loginState } from "./login";
import { programs } from "./programs";

async function describe(provider: Provider): Promise<Account> {
  const program = programs[provider];
  const account = { provider, label: null, hint: null };
  try {
    if (await program.isSignedIn()) {
      return { ...account, status: "connected", label: program.label };
    }
  } catch {
    // The program is missing, or gives no readable answer.
    const hint = `Moku could not run ${program.name}. Install it on the computer that runs Moku.`;
    return { ...account, status: "unavailable", hint };
  }
  const { isPending, hasFailed } = loginState(provider);
  if (isPending) return { ...account, status: "pending" };
  const hint = hasFailed ? program.failedHint : program.hint;
  return { ...account, status: "signed_out", hint };
}

export const listAccounts = () => Promise.all(providers.map(describe));

export async function signOut(provider: Provider) {
  cancelLogin(provider);
  const { ok } = await programs[provider].signOut();
  if (!ok) throw new Error(`Signing out of ${provider} failed`);
}
