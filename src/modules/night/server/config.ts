import "server-only";
import { homedir } from "node:os";
import path from "node:path";
import { z } from "zod";

const home = path.join(homedir(), ".moku");

const envSchema = z.object({
  /** The repo Moku fixes, as `owner/name`. */
  MOKU_REPO: z.string().regex(/^[\w.-]+\/[\w.-]+$/),
  MOKU_HOURS: z.coerce.number().positive().default(6.25),
  /** What Fixer runs before it finishes. */
  MOKU_TEST_COMMAND: z.string().default("npm test"),
  /** Outside this checkout, or pnpm would pick up Moku's own workspace. */
  MOKU_WORK_DIR: z.string().default(home),
  /** Only for a project that SonarQube scans by itself. All three or none. */
  SONAR_TOKEN: z.string().optional(),
  SONAR_PROJECT_KEY: z.string().optional(),
  SONAR_ORGANIZATION: z.string().optional(),
});

export type NightConfig = z.infer<typeof envSchema>;

/** Names what is missing or wrong, never a value. */
export function readConfig(): NightConfig {
  const result = envSchema.safeParse(process.env);
  if (result.success) return result.data;
  const names = result.error.issues.map((issue) => issue.path.join("."));
  throw new Error(`Set these in the environment: ${names.join(", ")}`);
}
