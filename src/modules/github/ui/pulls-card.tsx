"use client";

import { PlusIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FactCard } from "@/shared/ui/fact-card";
import { useIsGitHubReady, usePulls } from "../client";
import type { Pull } from "../contract";
import { IssueDialog } from "./issue-dialog";
import { PullRow } from "./pull-row";

/** The project's open pull requests. Hidden until GitHub is connected. */
export function PullsCard({
  projectId,
  repo,
  onReview,
}: {
  projectId: string;
  repo: string;
  onReview: (pull: Pull) => void;
}) {
  const isReady = useIsGitHubReady();
  const pulls = usePulls(projectId);
  const [isOpen, setIsOpen] = useState(false);
  if (!isReady) return null;

  return (
    <FactCard title="Pull requests">
      <div className="flex flex-col gap-1 py-2">
        {pulls.isPending && <Skeleton className="h-10 rounded-lg" />}
        {pulls.error && (
          <p className="py-1 text-body-2-regular text-text-secondary">
            {pulls.error.message}
          </p>
        )}
        {pulls.data?.length === 0 && (
          <p className="py-1 text-body-2-regular text-text-secondary">
            None are open.
          </p>
        )}
        {pulls.data && (
          <>
            <ul className="flex flex-col">
              {pulls.data.map((pull) => (
                <PullRow
                  key={pull.number}
                  pull={pull}
                  onReview={() => onReview(pull)}
                />
              ))}
            </ul>
            <Button variant="outline" onClick={() => setIsOpen(true)}>
              <PlusIcon />
              New issue
            </Button>
          </>
        )}
      </div>
      <IssueDialog
        projectId={projectId}
        repo={repo}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      />
    </FactCard>
  );
}
