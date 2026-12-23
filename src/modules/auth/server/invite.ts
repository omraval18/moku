import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { APIError } from "better-auth/api";
import type { SignUpRule } from "../contract";

const digest = (text: string) => createHash("sha256").update(text).digest();

/**
 * Everyone with an account can spend the owner's ChatGPT plan, so a server
 * takes nobody without its invite code.
 */
export function signUpRule(): SignUpRule {
  if (process.env.MOKU_INVITE_CODE) return "code";
  return process.env.NODE_ENV === "production" ? "closed" : "open";
}

export function checkInvite(code: unknown) {
  const rule = signUpRule();
  if (rule === "open") return;
  if (rule === "closed") {
    throw new APIError("FORBIDDEN", {
      message: "Set MOKU_INVITE_CODE on the server to allow new accounts.",
    });
  }
  const expected = digest(process.env.MOKU_INVITE_CODE as string);
  if (!timingSafeEqual(digest(String(code ?? "")), expected)) {
    throw new APIError("FORBIDDEN", {
      message: "This invite code is not right.",
    });
  }
}
