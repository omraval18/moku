import "server-only";
import { AppError } from "@/shared/server";
import type { AuthState, User } from "../contract";
import { auth } from "./auth";
import { signUpRule } from "./invite";

const store = async () => (await auth.$context).internalAdapter;

export const hasUsers = async () =>
  (await (await store()).countTotalUsers()) > 0;

export async function userOf(headers: Headers): Promise<User | null> {
  const session = await auth.api.getSession({ headers });
  if (!session) return null;
  const { id, name, email } = session.user;
  return { id, name, email };
}

/** For a route that acts for one person. The proxy has let only users in. */
export async function requireUser(headers: Headers): Promise<User> {
  const user = await userOf(headers);
  if (!user) throw new AppError("unauthorized", "Log in first.");
  return user;
}

export const authState = async (headers: Headers): Promise<AuthState> => ({
  user: await userOf(headers),
  signUp: signUpRule(),
});

/** For `pnpm reset-password`. Ends every session of the account. */
export async function setPassword(email: string, password: string) {
  const { password: hasher, internalAdapter } = await auth.$context;
  const found = await internalAdapter.findUserByEmail(email);
  if (!found) throw new AppError("not_found", `No account for ${email}`);
  const { id } = found.user;
  await internalAdapter.updatePassword(id, await hasher.hash(password));
  await internalAdapter.deleteUserSessions(id);
}
