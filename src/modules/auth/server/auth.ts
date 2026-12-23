import "server-only";
import { betterAuth } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { Pool } from "pg";
import { authPath, maxPassword, minPassword } from "../contract";
import { checkInvite } from "./invite";

const tenIn10Minutes = { window: 600, max: 10 };

export const auth = betterAuth({
  appName: "Moku",
  basePath: authPath,
  database: new Pool({ connectionString: process.env.DATABASE_URL }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: minPassword,
    maxPasswordLength: maxPassword,
  },
  // The proxy reads the session and cannot renew its cookie, so it just ends.
  session: { expiresIn: 30 * 86_400, disableSessionRefresh: true },
  // Better Auth counts per address, in production only.
  rateLimit: {
    customRules: {
      "/sign-in/email": tenIn10Minutes,
      "/sign-up/email": tenIn10Minutes,
    },
  },
  advanced: { cookiePrefix: "moku" },
  hooks: {
    before: createAuthMiddleware(async ({ path, body }) => {
      if (path === "/sign-up/email") checkInvite(body?.code);
    }),
  },
});
