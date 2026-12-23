import { z } from "zod";

export const connectSonarSchema = z.object({
  token: z
    .string()
    .trim()
    .regex(/^[\w-]{20,200}$/, "Paste the whole token"),
});
export const chooseOrganizationSchema = z.object({
  organization: z.string().min(1).max(255),
});

export type SonarOrganization = { key: string; name: string };
export type SonarConnection = {
  /** `included` comes with this Moku and is shared by everybody on it. */
  source: "none" | "own" | "included";
  /** Where Moku creates its projects. Null when not connected. */
  organization: SonarOrganization | null;
  /** The ones it may choose from. */
  organizations: SonarOrganization[];
};

export const sonarIssueSchema = z.object({
  key: z.string(),
  rule: z.string(),
  file: z.string(),
  line: z.number().int().nullable(),
  message: z.string(),
  type: z.enum(["BUG", "VULNERABILITY", "CODE_SMELL"]),
  severity: z.string(),
});
export type SonarIssue = z.infer<typeof sonarIssueSchema>;

/** `pending` when SonarQube has no verdict. */
export type Gate = "passed" | "failed" | "pending";

/** What SonarQube knows about a project, or about one pull request. */
export type Scan =
  | { state: "off" }
  /** There is no code to scan yet. */
  | { state: "waiting" }
  | { state: "scanning" }
  /** The reason is safe to show, and says what to do. */
  | { state: "failed"; reason: string }
  | {
      state: "ready";
      total: number;
      /** The worst ones, at most 100. */
      issues: SonarIssue[];
      gate: Gate;
      url: string;
    };
