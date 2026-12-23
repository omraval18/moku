import { GitPullRequestIcon } from "lucide-react";

export const prUrl = (repo: string, pr: number) =>
  `https://github.com/${repo}/pull/${pr}`;

export function PrNumber({ pr }: { pr: number }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-0.5 tabular-nums">
      <GitPullRequestIcon className="size-3" aria-hidden />
      <span className="sr-only">Pull request </span>#{pr}
    </span>
  );
}
