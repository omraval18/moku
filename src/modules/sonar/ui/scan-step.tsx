"use client";

import Link from "next/link";
import { Step } from "@/modules/code/ui";
import { useProjectScan, useScanAgain } from "../client";

const linkStyle =
  "rounded-sm text-text-primary underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Whether SonarQube has looked at this project, and what it found. */
export function ScanStep({ projectId }: { projectId: string }) {
  const { data: scan } = useProjectScan(projectId);
  const again = useScanAgain(projectId);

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
          {scan.issues === 0
            ? "No open issues. "
            : `${scan.issues.toLocaleString()} open ${scan.issues === 1 ? "issue" : "issues"}. `}
          <a
            href={scan.url}
            target="_blank"
            rel="noreferrer"
            className={linkStyle}
          >
            See them
          </a>
        </Step>
      );
    default:
      return null;
  }
}
