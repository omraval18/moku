"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FactCard } from "@/shared/ui/fact-card";
import { useThreads } from "../client";
import { isActive } from "../contract";
import { ThreadRow } from "./thread-row";

/** That many finished ones show without asking. */
const shortList = 3;

/** Who works in the background on a task, and who did. */
export function ThreadsCard({
  taskId,
  openId,
  onOpen,
}: {
  taskId: string;
  openId?: string;
  onOpen?: () => void;
}) {
  const threads = useThreads(taskId).data?.threads;
  const [showsAll, setShowsAll] = useState(false);
  if (!threads?.length) return null;
  const active = threads.filter(isActive);
  const ended = threads.filter((thread) => !isActive(thread)).reverse();
  const hidden = ended.length - shortList;
  const shown = [...active, ...(showsAll ? ended : ended.slice(0, shortList))];

  return (
    <FactCard>
      <div className="flex flex-col gap-1 py-3">
        <h3 className="text-caption-1-medium text-text-secondary">
          {active.length ? "Working now" : "Threads"}
        </h3>
        <ul className="-mx-1.5 flex flex-col">
          {shown.map((thread) => (
            <li key={thread.id}>
              <ThreadRow
                thread={thread}
                isOpen={thread.id === openId}
                onOpen={onOpen}
              />
            </li>
          ))}
        </ul>
        {hidden > 0 && (
          <Button
            variant="ghost"
            size="sm"
            aria-expanded={showsAll}
            onClick={() => setShowsAll(!showsAll)}
          >
            {showsAll ? "Show fewer" : `Show ${hidden} more`}
          </Button>
        )}
      </div>
    </FactCard>
  );
}
