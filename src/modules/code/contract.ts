import { z } from "zod";

export const codeCheckSchema = z.enum(["typecheck", "test", "build"]);

/** What Moku knows about a project's code on this server. */
export const projectCodeSchema = z.discriminatedUnion("state", [
  z.object({ state: z.literal("loading") }),
  z.object({
    state: z.literal("failed"),
    /** Safe to show, and says what to do. */
    reason: z.string(),
  }),
  z.object({
    state: z.literal("ready"),
    branch: z.string(),
    commit: z.string(),
    files: z.number().int(),
    /** Languages and frameworks, the most telling first. */
    stack: z.array(z.string()),
    /** What Moku can run on a fix at night. Without `test` it cannot work. */
    checks: z.array(codeCheckSchema),
  }),
]);

export type ProjectCode = z.infer<typeof projectCodeSchema>;
export type ReadyCode = Extract<ProjectCode, { state: "ready" }>;
export type CodeCheck = z.infer<typeof codeCheckSchema>;
