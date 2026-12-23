import { z } from "zod";

export const connectSchema = z.object({
  /** Whose app it becomes. Left out for the user's own account. */
  organization: z
    .string()
    .trim()
    .regex(/^[a-z\d](?:[a-z\d-]{0,38})$/i, "Use the organization's short name")
    .optional(),
});

/** GitHub sends the browser back with these. */
export const callbackSchema = z.object({
  code: z.string().regex(/^[\w-]{1,200}$/),
  state: z.string().max(200),
});

export const createIssueSchema = z.object({
  title: z.string().trim().min(1, "Give it a title").max(200),
  body: z.string().trim().max(20_000),
  /** Adds the `moku` label: the night starts with the files it names. */
  isFirst: z.boolean(),
});

export type CreateIssue = z.infer<typeof createIssueSchema>;
/** A form the browser posts to GitHub to register the app. */
export type AppForm = { action: string; manifest: string };
/** An account or organization that let the app in. */
export type Installation = {
  id: number;
  login: string;
  avatarUrl: string;
  repos: "all" | "selected";
  manageUrl: string;
};
export type GitHubConnection = {
  app: { name: string; url: string; installUrl: string } | null;
  installations: Installation[];
  /** Why GitHub refused, when it did. */
  problem?: string;
};
export type Repo = { name: string; isPrivate: boolean };
export type PullState =
  | "draft"
  | "failing"
  | "checking"
  | "changes"
  | "approved"
  | "open";
export type Pull = {
  number: number;
  title: string;
  url: string;
  state: PullState;
  /** From a branch of the night. */
  isMoku: boolean;
};
export type Issue = { number: number; url: string };
