import "server-only";
import { randomBytes } from "node:crypto";
import { jsonFile } from "@/shared/server";
import { digest } from "./password";

export const sessionDays = 30;
type Session = { userId: string; expiresAt: string };
/** Keyed by the token's hash, so the file alone logs nobody in. */
const sessions = () => jsonFile<Record<string, Session>>(["sessions"], {});

const isActive = ({ expiresAt }: Session) => Date.parse(expiresAt) > Date.now();

const keepOnly = (test: (key: string, session: Session) => boolean) =>
  sessions().update((all) =>
    Object.fromEntries(
      Object.entries(all).filter(
        ([key, item]) => isActive(item) && test(key, item),
      ),
    ),
  );

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + sessionDays * 86_400_000);
  await keepOnly(() => true);
  await sessions().update((all) => ({
    ...all,
    [digest(token)]: { userId, expiresAt: expiresAt.toISOString() },
  }));
  return token;
}

export async function userIdOf(token: string | undefined) {
  if (!token) return undefined;
  const session = (await sessions().read())[digest(token)];
  return session && isActive(session) ? session.userId : undefined;
}

export const endSession = (token: string) =>
  keepOnly((key) => key !== digest(token));
export const endSessionsOf = (userId: string) =>
  keepOnly((_, session) => session.userId !== userId);
