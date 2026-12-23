"use client";

import { useEffect, useState } from "react";
import type { Thread } from "../contract";
import { durationOf } from "./duration";

/** How long a thread has worked. Counts while it does. */
export function Elapsed({ thread }: { thread: Thread }) {
  const { state, startedAt, endedAt } = thread;
  const isCounting = state === "working";
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!isCounting) return;
    const timer = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(timer);
  }, [isCounting]);

  const end = isCounting ? now : endedAt;
  if (state === "queued" || !end) return null;
  return (
    <span className="shrink-0 text-caption-1-medium text-text-secondary tabular-nums">
      {durationOf(startedAt, end)}
    </span>
  );
}
