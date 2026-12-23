import { randomBytes } from "node:crypto";
import { setPassword } from "@/modules/auth/server";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Use: pnpm reset-password you@example.com");
  process.exit(1);
}
const password = randomBytes(12).toString("base64url");
try {
  await setPassword(email, password);
  console.log(`New password for ${email}: ${password}`);
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
process.exit();
