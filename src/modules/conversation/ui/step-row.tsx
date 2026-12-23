import {
  BanIcon,
  ChevronRightIcon,
  CircleXIcon,
  FileTextIcon,
  LoaderCircleIcon,
  type LucideIcon,
  PackageIcon,
  SearchIcon,
  SquarePenIcon,
  SquareTerminalIcon,
  WrenchIcon,
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Diff, LineCount } from "@/modules/code/ui";
import { cx } from "@/utils/cx";
import type { Step } from "../contract";

const kinds: Record<
  Step["kind"],
  { icon: LucideIcon; now: string; done: string }
> = {
  setup: { icon: PackageIcon, now: "Installing", done: "Installed" },
  read: { icon: FileTextIcon, now: "Reading", done: "Read" },
  search: { icon: SearchIcon, now: "Searching", done: "Searched" },
  edit: { icon: SquarePenIcon, now: "Editing", done: "Edited" },
  run: { icon: SquareTerminalIcon, now: "Running", done: "Ran" },
  other: { icon: WrenchIcon, now: "Using", done: "Used" },
};

const problems = {
  failed: { icon: CircleXIcon, label: "Failed", tone: "text-status-rose-text" },
  denied: { icon: BanIcon, label: "Not allowed", tone: "text-text-secondary" },
  stopped: { icon: BanIcon, label: "Stopped", tone: "text-text-secondary" },
};

/** One tool call. Opens to its diff or to what the command printed. */
export function StepRow({ step, isLive }: { step: Step; isLive: boolean }) {
  const state = step.state === "running" && !isLive ? "stopped" : step.state;
  const { icon: Icon, now, done } = kinds[step.kind];
  const isRunning = state === "running";
  /** A command that failed still ran. Anything else did not happen. */
  const didNot = isRunning || (state !== "done" && step.kind !== "run");
  const problem =
    state === "running" || state === "done" ? null : problems[state];
  const files = step.files?.filter(({ patch }) => patch) ?? [];
  const hasMore = Boolean(step.output || files.length || step.kind === "run");

  const row = (
    <>
      {isRunning ? (
        <LoaderCircleIcon className="size-4 shrink-0 text-text-secondary motion-safe:animate-spin" />
      ) : (
        <Icon className="size-4 shrink-0 text-text-secondary" />
      )}
      <span
        className={cx(
          "shrink-0 text-body-2-regular text-text-secondary",
          isRunning && "agent-progress-loading-text",
        )}
      >
        {didNot ? now : done}
      </span>
      <span
        dir="ltr"
        className="min-w-0 truncate font-mono text-[12px] text-text-primary"
      >
        {step.title}
      </span>
      {files.length > 0 && <LineCount files={files} />}
      {problem && (
        <span
          className={cx(
            "flex shrink-0 items-center gap-1 text-caption-1-medium",
            problem.tone,
          )}
        >
          <problem.icon className="size-3.5" />
          {problem.label}
        </span>
      )}
    </>
  );
  const rowStyle = "flex h-7 w-full min-w-0 items-center gap-2 text-start";
  if (!hasMore) return <div className={rowStyle}>{row}</div>;
  return (
    <Collapsible>
      <CollapsibleTrigger
        className={cx(
          rowStyle,
          "group cursor-pointer rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring",
        )}
      >
        {row}
        <ChevronRightIcon className="size-3.5 shrink-0 text-text-secondary opacity-60 transition-[transform,opacity] duration-150 group-hover:opacity-100 group-data-panel-open:rotate-90 motion-reduce:transition-none" />
      </CollapsibleTrigger>
      <CollapsibleContent className="my-1.5 overflow-hidden rounded-xl border border-separator-border bg-background-secondary-default">
        {files.map(({ path, patch }) => (
          <div
            key={path}
            className="not-first:border-separator-border not-first:border-t"
          >
            {files.length > 1 && (
              <p
                dir="ltr"
                className="truncate px-3 pt-2 font-mono text-[12px] text-text-secondary"
              >
                {path}
              </p>
            )}
            <Diff patch={patch} />
          </div>
        ))}
        {step.kind === "run" && <Terminal step={step} isRunning={isRunning} />}
        {step.kind !== "run" && step.output && (
          <p className="whitespace-pre-wrap px-3 py-2 text-body-2-regular text-text-secondary">
            {step.output}
          </p>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}

function Terminal({ step, isRunning }: { step: Step; isRunning: boolean }) {
  const quiet = isRunning ? "Still running…" : "It printed nothing.";
  return (
    <div className="px-3 py-2">
      {step.note && (
        <p className="mb-1.5 text-body-2-regular text-text-secondary">
          {step.note}
        </p>
      )}
      <pre
        // biome-ignore lint/a11y/noNoninteractiveTabindex: scrolls with the keyboard
        tabIndex={0}
        dir="ltr"
        className="max-h-80 overflow-auto whitespace-pre-wrap font-mono text-[12px] text-text-secondary leading-5 outline-none [scrollbar-width:thin] focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="text-text-primary">$ {step.title}</span>
        {"\n"}
        {step.output ?? quiet}
      </pre>
    </div>
  );
}
