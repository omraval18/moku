"use client";

import {
  CircleAlertIcon,
  CircleCheckIcon,
  LoaderCircleIcon,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { cx } from "@/utils/cx";
import { useScan, useScanAgain } from "../client";
import { IssuesDialog } from "./issues-dialog";

/** What SonarQube says about the pull request of a conversation. */
export function PullScanRow({
  taskId,
  pull,
  onFix,
}: {
  taskId: string;
  pull: number;
  onFix: (request: string) => void;
}) {
  const { data: scan } = useScan({ taskId });
  const again = useScanAgain({ taskId });
  const [isOpen, setIsOpen] = useState(false);

  if (scan?.state === "scanning") {
    return (
      <Row Icon={LoaderCircleIcon} tone="motion-safe:animate-spin">
        SonarQube checks the pull request
      </Row>
    );
  }
  if (scan?.state === "failed") {
    return (
      <Row
        Icon={CircleAlertIcon}
        tone="text-status-orange-text"
        action={
          <Button
            variant="ghost"
            size="sm"
            disabled={again.isPending}
            onClick={() => again.mutate()}
          >
            Try again
          </Button>
        }
      >
        SonarQube could not check it. {scan.reason}
      </Row>
    );
  }
  if (scan?.state !== "ready") return null;
  const isGood = scan.gate !== "failed" && scan.total === 0;
  return (
    <Row
      Icon={isGood ? CircleCheckIcon : CircleAlertIcon}
      tone={isGood ? "text-status-lime-text" : "text-status-orange-text"}
      action={
        scan.total > 0 && (
          <Button variant="ghost" size="sm" onClick={() => setIsOpen(true)}>
            {scan.total === 1 ? "See issue" : "See issues"}
          </Button>
        )
      }
    >
      {scan.total === 0
        ? "SonarQube found no new issues"
        : `SonarQube found ${scan.total.toLocaleString()} new ${scan.total === 1 ? "issue" : "issues"}`}
      {scan.gate === "failed" && ". The quality gate failed"}
      <IssuesDialog
        scan={scan}
        pull={pull}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onFix={onFix}
      />
    </Row>
  );
}

function Row({
  Icon,
  tone,
  action,
  children,
}: {
  Icon: typeof CircleCheckIcon;
  tone: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-10 items-center gap-2 border-separator-border border-t py-1 ps-4 pe-1.5 text-body-2-regular text-text-secondary">
      <Icon aria-hidden="true" className={cx("size-4 shrink-0", tone)} />
      <p className="wrap-anywhere min-w-0 flex-1" aria-live="polite">
        {children}
      </p>
      {action}
    </div>
  );
}
