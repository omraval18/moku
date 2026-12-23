import "server-only";
import { AppError, jsonFile, newId } from "@/shared/server";
import type { Login, SignUp, SignUpRule, User } from "../contract";
import { countTry, forgetTries } from "./limit";
import { hashPassword, isPassword, isSameText } from "./password";
import { endSessionsOf, userIdOf } from "./sessions";

type StoredUser = User & { password: string; createdAt: string };
const users = () => jsonFile<StoredUser[]>(["users"], []);

const publicPart = ({ id, name, email }: StoredUser): User => ({
  id,
  name,
  email,
});

export const hasUsers = async () => (await users().read()).length > 0;

export async function userOf(token: string | undefined): Promise<User | null> {
  const id = await userIdOf(token);
  const user = id && (await users().read()).find((item) => item.id === id);
  return user ? publicPart(user) : null;
}

/**
 * Everyone with an account can spend the owner's ChatGPT plan, so a server
 * takes nobody without its invite code.
 */
export function signUpRule(): SignUpRule {
  if (process.env.MOKU_INVITE_CODE) return "code";
  return process.env.NODE_ENV === "production" ? "closed" : "open";
}

export async function signUp({ name, email, password, code }: SignUp) {
  const rule = signUpRule();
  if (rule === "closed") {
    throw new AppError(
      "invalid_request",
      "Set MOKU_INVITE_CODE on the server to allow new accounts.",
    );
  }
  if (rule === "code") {
    countTry("invite code");
    const expected = process.env.MOKU_INVITE_CODE as string;
    if (!isSameText(code ?? "", expected)) {
      throw new AppError("invalid_request", "This invite code is not right.");
    }
    forgetTries("invite code");
  }
  const user: StoredUser = {
    id: newId(),
    name,
    email,
    password: await hashPassword(password),
    createdAt: new Date().toISOString(),
  };
  await users().update((all) => {
    if (all.some((other) => other.email === email)) {
      throw new AppError("conflict", "This email already has an account.");
    }
    return [...all, user];
  });
  return publicPart(user);
}

export async function login({ email, password }: Login) {
  countTry(email);
  const user = (await users().read()).find((item) => item.email === email);
  if (!(await isPassword(password, user?.password)) || !user) {
    throw new AppError("unauthorized", "The email or password is wrong.");
  }
  forgetTries(email);
  return publicPart(user);
}

/** For `pnpm reset-password`. Ends every session of the account. */
export async function setPassword(email: string, password: string) {
  const hash = await hashPassword(password);
  const all = await users().update((current) =>
    current.map((user) =>
      user.email === email ? { ...user, password: hash } : user,
    ),
  );
  const user = all.find((item) => item.email === email);
  if (!user) throw new AppError("not_found", `No account for ${email}`);
  await endSessionsOf(user.id);
}
