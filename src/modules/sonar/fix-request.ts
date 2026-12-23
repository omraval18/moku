import type { SonarIssue } from "./contract";

export const placeOf = ({ file, line }: SonarIssue) =>
  line ? `${file}:${line}` : file;

/** What the user says to the crew by picking issues. */
export function fixRequest(issues: SonarIssue[], pull?: number) {
  const files = [...new Set(issues.map(({ file }) => file))];
  const what =
    issues.length === 1
      ? "a SonarQube issue"
      : `${issues.length} SonarQube issues`;
  const where = pull
    ? ` in pull request #${pull}`
    : ` in ${files.length > 2 ? `${files.length} files` : files.map((file) => file.split("/").at(-1)).join(" and ")}`;
  const list = issues.map(
    (issue, index) =>
      `${index + 1}. ${placeOf(issue)}: ${issue.message.replace(/\s+/g, " ").trim()} (${issue.rule})`,
  );
  return [
    `Fix ${what}${where}`,
    list.join("\n"),
    "Change nothing else, keep the behavior the same, and have the result reviewed.",
  ].join("\n\n");
}
