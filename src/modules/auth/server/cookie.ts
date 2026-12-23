import "server-only";
import { cookies, headers } from "next/headers";
import type { AuthState, User } from "../contract";
import { endSession, sessionDays, startSession } from "./sessions";
import { signUpRule, userOf } from "./users";

export const sessionCookie = "moku_session";

/** Logs this browser in. */
export async function remember(user: User): Promise<User> {
  const token = await startSession(user.id);
  // Plain HTTP is only used on this computer or through an SSH tunnel.
  const secure = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(sessionCookie, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: sessionDays * 86_400,
  });
  return user;
}

export async function forget() {
  const jar = await cookies();
  const token = jar.get(sessionCookie)?.value;
  if (token) await endSession(token);
  jar.delete(sessionCookie);
}

export async function authState(): Promise<AuthState> {
  const token = (await cookies()).get(sessionCookie)?.value;
  return { user: await userOf(token), signUp: signUpRule() };
}
