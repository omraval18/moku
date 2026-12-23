"use client";

import Link from "next/link";
import { useState } from "react";
import { Step } from "@/modules/code/ui";
import { useScan, useScanAgain } from "../client";
import { IssuesDialog } from "./issues-dialog";

const linkStyle =
  "cursor-pointer rounded-sm text-text-primary underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Whether SonarQube has looked at this project, and what it found. */
export function ScanStep({
  projectId,
  onFix,
}: {
  projectId: string;
  onFix: (request: string) => void;
}) {
  const { data: scan } = useScan({ projectId });
  const again = useScanAgain({ projectId });
  const [isOpen, setIsOpen] = useState(false);

  switch (scan?.state) {
    case "off":
      return (
        <Step state="stuck" title="No SonarQube scan">
          <Link href="/settings" className={linkStyle}>
            Connect SonarQube
          </Link>{" "}
          once, and Moku scans every project by itself.
        </Step>
      );
    case "scanning":
      return (
        <Step state="busy" title="Scanning with SonarQube">
          This can take a few minutes. You can keep working.
        </Step>
      );
    case "failed":
      return (
        <Step state="stuck" title="The SonarQube scan failed">
          {scan.reason}{" "}
          <button
            type="button"
            className={linkStyle}
            disabled={again.isPending}
            onClick={() => again.mutate()}
          >
            Scan again
          </button>
        </Step>
      );
    case "ready":
      return (
        <Step state="done" title="Scanned with SonarQube">
          {scan.total === 0 ? (
            "No open issues."
          ) : (
            <>
              {scan.total.toLocaleString()} open{" "}
              {scan.total === 1 ? "issue" : "issues"}.{" "}
              <button
                type="button"
                className={linkStyle}
                onClick={() => setIsOpen(true)}
              >
                Pick what to fix
              </button>
              <IssuesDialog
                scan={scan}
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
                onFix={onFix}
              />
            </>
          )}
        </Step>
      );
    default:
      return null;
  }
}
