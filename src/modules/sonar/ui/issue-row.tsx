import { Checkbox } from "@/components/ui/checkbox";
import { cx } from "@/utils/cx";
import type { SonarIssue } from "../contract";
import { placeOf } from "../fix-request";

const severities: Record<string, [name: string, tone: string]> = {
  BLOCKER: ["Blocker", "text-text-error-primary"],
  CRITICAL: ["Critical", "text-text-error-primary"],
  MAJOR: ["Major", "text-status-orange-text"],
  MINOR: ["Minor", "text-text-secondary"],
  INFO: ["Info", "text-text-secondary"],
};
const types: Record<SonarIssue["type"], string> = {
  BUG: "Bug",
  VULNERABILITY: "Vulnerability",
  CODE_SMELL: "Code smell",
};

export function IssueRow({
  issue,
  isPicked,
  isDisabled,
  onPick,
}: {
  issue: SonarIssue;
  isPicked: boolean;
  isDisabled: boolean;
  onPick: (isPicked: boolean) => void;
}) {
  const [severity, tone] = severities[issue.severity] ?? [
    issue.severity,
    "text-text-secondary",
  ];
  return (
    <li>
      {/* biome-ignore lint/a11y/noLabelWithoutControl: the checkbox is inside */}
      <label
        className={cx(
          "flex items-start gap-3 rounded-xl p-2 transition-colors duration-150",
          isDisabled
            ? "cursor-not-allowed opacity-60"
            : "cursor-pointer hover:bg-background-tertiary-default/50",
        )}
      >
        <Checkbox
          checked={isPicked}
          disabled={isDisabled}
          onCheckedChange={onPick}
          className="mt-0.5"
        />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="wrap-anywhere text-body-regular text-text-primary">
            {issue.message}
          </span>
          <span className="text-body-2-regular text-text-secondary">
            <span className={cx("text-body-2-medium", tone)}>{severity}</span>
            {` · ${types[issue.type]}`}
          </span>
          <span
            dir="ltr"
            title={placeOf(issue)}
            className="truncate font-mono text-[12px] text-text-secondary"
          >
            {placeOf(issue)}
          </span>
        </span>
      </label>
    </li>
  );
}
