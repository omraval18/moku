"use client";

import { ListChecksIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useScan } from "../client";
import { IssuesDialog } from "./issues-dialog";

/** Nothing until a scan has found something to fix. */
export function PickIssuesButton({
  projectId,
  onFix,
}: {
  projectId: string;
  onFix: (request: string) => void;
}) {
  const { data: scan } = useScan({ projectId });
  const [isOpen, setIsOpen] = useState(false);
  if (scan?.state !== "ready" || scan.total === 0) return null;
  return (
    <>
      <Button variant="outline" onClick={() => setIsOpen(true)}>
        <ListChecksIcon />
        {scan.total === 1
          ? "Fix the open SonarQube issue"
          : `Pick from ${scan.total.toLocaleString()} SonarQube issues`}
      </Button>
      <IssuesDialog
        scan={scan}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onFix={onFix}
      />
    </>
  );
}
