import { createHash } from "node:crypto";
import path from "node:path";
import type { NightJob, SonarIssue } from "../../contract";
import { hasTest, isSensitive, isTestFile } from "./files";

export type QueueContext = {
  /** Every tracked file of the target repo. */
  files: string[];
  /** The queue so far. A file that has a job never gets a second one. */
  existing: NightJob[];
  /** Title and body of each open GitHub issue labelled `moku`. */
  labelled: string[];
};

const issuesPerJob = 3;
const severities = ["BLOCKER", "CRITICAL", "MAJOR", "MINOR", "INFO"];

/** The new jobs for these issues, most urgent first. */
export function newJobs(
  issues: SonarIssue[],
  { files, existing, labelled }: QueueContext,
): NightJob[] {
  const tracked = new Set(files);
  const taken = new Set(existing.map((job) => job.file));
  const isLabelled = (file: string) =>
    labelled.some((text) => mentions(text, file));

  const rank = (issue: SonarIssue) => {
    const kind = issue.type === "CODE_SMELL" ? 2 : 1;
    const severity = severities.indexOf(issue.severity);
    const level = severity < 0 ? severities.length : severity;
    return (isLabelled(issue.file) ? 0 : kind * 10) + level;
  };

  const eligible = issues.filter(
    (issue) =>
      tracked.has(issue.file) &&
      !taken.has(issue.file) &&
      !isTestFile(issue.file) &&
      (issue.type !== "CODE_SMELL" ||
        isLabelled(issue.file) ||
        isSensitive(issue) ||
        hasTest(issue.file, files)),
  );
  eligible.sort(
    (a, b) =>
      rank(a) - rank(b) ||
      a.file.localeCompare(b.file) ||
      (a.line ?? 0) - (b.line ?? 0),
  );

  const byFile = Map.groupBy(eligible, (issue) => issue.file);
  return [...byFile].map(([file, found]) => {
    const sensitive = found.some(isSensitive);
    return newJob(file, found.slice(0, issuesPerJob), sensitive);
  });
}

/** `a.ts` must not match inside `data.ts` or `a.tsx`. */
function mentions(text: string, file: string) {
  const escaped = file.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\w-])${escaped}(?![\\w-])`).test(text);
}

function newJob(
  file: string,
  issues: SonarIssue[],
  sensitive: boolean,
): NightJob {
  const keys = issues.map((issue) => issue.key);
  // Safe as a file name and branch name, and new when the issues are new.
  const name = path.posix.parse(file).name.replace(/[^a-zA-Z0-9]+/g, "-");
  const hash = createHash("sha256")
    .update([file, ...keys].join("\n"))
    .digest("hex")
    .slice(0, 8);
  const id = `${name.replace(/^-|-$/g, "") || "file"}-${hash}`.toLowerCase();

  return {
    id,
    file,
    issues: keys,
    state: sensitive ? "needs_you" : "queued",
    step: null,
    try: 1,
    branch: `moku/${id}`,
    pr: null,
    sha: null,
    brief: null,
    fixerSession: null,
    lastError: sensitive
      ? "Touches login, payment, encryption or secrets"
      : null,
    tokens: 0,
  };
}
