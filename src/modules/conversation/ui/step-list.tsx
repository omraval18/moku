"use client";

import { ChevronRightIcon } from "lucide-react";
import { useState } from "react";
import { LineCount } from "@/modules/code/ui";
import { cx } from "@/utils/cx";
import type { Step } from "../contract";
import { StepRow } from "./step-row";

export type StepItem = { id: string; step: Step };

/** That many need no summary. */
const shortList = 3;

const count = (n: number, one: string, many = `${one}s`) =>
  n && `${n} ${n === 1 ? one : many}`;

/** What a finished run of steps came to, such as "Read 4 files, ran 2 commands". */
function summaryOf(steps: Step[]) {
  const titles = (kind: Step["kind"]) =>
    steps.filter((step) => step.kind === kind).map(({ title }) => title);
  const edited = steps.flatMap(({ files = [] }) => files.map((f) => f.path));
  const parts = [
    [count(new Set(edited).size, "file"), "edited"],
    [count(titles("run").length, "command"), "ran"],
    [count(new Set(titles("read")).size, "file"), "read"],
    [count(titles("search").length, "search", "searches"), "made"],
    [count(titles("other").length, "other step"), "took"],
  ].flatMap(([what, verb]) => (what ? [`${verb} ${what}`] : []));
  const text = parts.join(", ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Shows the newest steps while they run, and sums them up afterwards. */
export function StepList({
  items,
  isLive,
}: {
  items: StepItem[];
  /** The last thing in a reply that is still being written. */
  isLive: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const isShort = items.length <= shortList;
  const shown =
    isOpen || isShort ? items : isLive ? items.slice(-shortList) : [];
  const steps = items.map(({ step }) => step);
  const edits = steps.flatMap(({ files = [] }) => files);
  // A search that finds nothing is no news.
  const hasFailed = steps.some(
    ({ state, kind }) =>
      state === "failed" && (kind === "run" || kind === "edit"),
  );

  return (
    <div className="flex min-w-0 flex-col">
      {!isShort && (
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          className="group flex h-7 min-w-0 cursor-pointer items-center gap-2 self-start rounded-md text-body-2-regular text-text-secondary outline-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="truncate">{summaryOf(steps)}</span>
          {edits.length > 0 && <LineCount files={edits} />}
          {hasFailed && !isLive && (
            <span className="shrink-0 text-caption-1-medium">
              Some steps failed
            </span>
          )}
          <ChevronRightIcon
            className={cx(
              "size-3.5 shrink-0 opacity-60 transition-transform duration-150 group-hover:opacity-100 motion-reduce:transition-none",
              isOpen && "rotate-90",
            )}
          />
        </button>
      )}
      {shown.length > 0 && (
        <ol
          className={cx(
            "flex min-w-0 flex-col",
            !isShort && "ms-1.5 border-separator-border border-s ps-3",
          )}
        >
          {shown.map(({ id, step }) => (
            <li key={id} className="step-in min-w-0">
              <StepRow step={step} isLive={isLive} />
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
