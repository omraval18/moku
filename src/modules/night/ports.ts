import type { NightJob, SonarIssue, StepName } from "./contract";

/**
 * How a step ends. `retry` counts one try and hands `reason` to Fixer, `wait`
 * runs the step again without counting, `park` leaves the job to a person, and
 * `stop` ends the night: the code is wrong.
 */
export type StepOutcome = { changes?: Partial<NightJob> } & (
  | { kind: "done" }
  | { kind: "retry" | "wait" | "park" | "stop"; reason: string }
);

/** Every step must be safe to run twice, because a kill repeats the last one. */
export type Step = (job: NightJob) => Promise<StepOutcome>;
export type Steps = Record<StepName, Step>;

export type Sonar = {
  /** Open issues on main. */
  openIssues(): Promise<SonarIssue[]>;
  /** New issues a pull request adds. */
  pullRequestIssues(pr: number): Promise<SonarIssue[]>;
  ruleText(rule: string): Promise<string>;
  /** The quality gate of this exact commit. May take 15 minutes or more. */
  gate(pull: {
    pr: number;
    sha: string;
    branch: string;
  }): Promise<"passed" | "failed" | "pending">;
};

export type AgentRun = { text: string; session: string | null; tokens: number };

/** Throws `ProviderLost` when the model provider is gone, so no try is counted. */
export type Agents = {
  scout(input: {
    worktree: string;
    file: string;
    issues: SonarIssue[];
    rules: string;
  }): Promise<AgentRun & { risk: "low" | "medium" | "high" }>;
  fix(input: {
    worktree: string;
    file: string;
    brief: string;
    lastError: string | null;
    session: string | null;
  }): Promise<AgentRun>;
  review(input: {
    worktree: string;
    brief: string;
    diff: string;
  }): Promise<AgentRun & { approved: boolean }>;
};

export class ProviderLost extends Error {}

/** One git worktree per job, on the job's branch. */
export type Worktrees = {
  /** Creates it, or resets it to the branch's last commit. Returns its path. */
  prepare(job: NightJob): Promise<string>;
  path(job: NightJob): string;
  diff(job: NightJob): Promise<string>;
};

export type Judge = {
  /** Gets the packages, so that Fixer can run the tests without a network. */
  install(worktree: string): Promise<void>;
  /** The reasons to reject the change. An empty list is a pass. */
  check(job: NightJob, worktree: string, diff: string): Promise<string[]>;
};

export type Clerk = {
  /** Commits, pushes and opens the draft, or finds what an earlier run left. */
  openPullRequest(job: NightJob): Promise<{ pr: number; sha: string }>;
  /** Comments once per job and try, then marks the pull request ready. */
  finish(job: NightJob, proof: string): Promise<void>;
};
