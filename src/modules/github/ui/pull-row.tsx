import {
  CircleCheckIcon,
  CircleDashedIcon,
  CircleXIcon,
  GitPullRequestDraftIcon,
  GitPullRequestIcon,
  type LucideIcon,
  MessageSquareWarningIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Art } from "@/shared/ui/art";
import { cx } from "@/utils/cx";
import type { Pull, PullState } from "../contract";

const states: Record<PullState, [LucideIcon, string]> = {
  draft: [GitPullRequestDraftIcon, "Draft"],
  failing: [CircleXIcon, "Checks failed"],
  checking: [CircleDashedIcon, "Checks running"],
  changes: [MessageSquareWarningIcon, "Changes requested"],
  approved: [CircleCheckIcon, "Approved"],
  open: [GitPullRequestIcon, "Waiting for review"],
};

export function PullRow({
  pull,
  onReview,
}: {
  pull: Pull;
  onReview: () => void;
}) {
  const [Icon, label] = states[pull.state];
  const needsPerson = pull.state === "failing" || pull.state === "changes";
  return (
    <li className="flex items-center gap-1">
      <a
        href={pull.url}
        target="_blank"
        rel="noreferrer"
        className="-ms-2 flex min-w-0 flex-1 items-start gap-2 rounded-lg p-2 outline-none transition-colors duration-150 hover:bg-background-tertiary-default focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Icon
          aria-hidden
          className={cx(
            "mt-0.5 size-4 shrink-0",
            needsPerson ? "text-destructive" : "text-text-secondary",
          )}
        />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 wrap-anywhere text-body-2-medium text-text-primary">
            {pull.title}
          </span>
          <span
            className={cx(
              "block text-body-2-regular",
              needsPerson ? "text-destructive" : "text-text-secondary",
            )}
          >
            #{pull.number} · {label}
          </span>
        </span>
        {pull.isMoku && (
          <>
            <Art src="/brand/logo-head.svg" className="size-5 rounded-md" />
            <span className="sr-only">from Moku</span>
          </>
        )}
      </a>
      <Button variant="ghost" size="sm" className="-me-2" onClick={onReview}>
        Review<span className="sr-only"> #{pull.number}</span>
      </Button>
    </li>
  );
}
