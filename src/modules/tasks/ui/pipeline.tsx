import { CheckIcon } from "lucide-react";
import { Character, type CharacterName } from "@/shared/ui/character";
import { cx } from "@/utils/cx";
import type { Job, JobStep, TaskState } from "../contract";

type Stage = {
  name: string;
  work: string;
  character: CharacterName;
  steps: JobStep[];
};

const stages: Stage[] = [
  {
    name: "Scout",
    work: "Reads the issues",
    character: "scout",
    steps: ["brief"],
  },
  { name: "Fixer", work: "Writes the fix", character: "fixer", steps: ["fix"] },
  {
    name: "Judge",
    work: "Runs the checks",
    character: "judge",
    steps: ["judge"],
  },
  {
    name: "Reviewer",
    work: "Reads the diff",
    character: "tester",
    steps: ["review"],
  },
  {
    name: "Clerk",
    work: "PR and quality gate",
    character: "clerk",
    steps: ["pr", "gate"],
  },
];

const progressLabels = {
  done: "Done",
  working: "Working now",
  stopped: "Stopped here",
  skipped: "Skipped here",
  waiting: "Waiting",
};

type Progress = keyof typeof progressLabels;

/** Who stands in for a stage that isn't doing or done with its own work. */
const standIns: Partial<Record<Progress, CharacterName>> = {
  stopped: "oops",
  skipped: "guard",
  waiting: "nap",
};

const progressAtStep: Record<TaskState, Progress> = {
  idle: "waiting",
  queued: "waiting",
  running: "working",
  ready: "done",
  needs_you: "stopped",
  skipped: "skipped",
};

function progressOf(index: number, state: TaskState, step: Job["step"]) {
  if (state === "ready") return "done";
  const current = stages.findIndex(({ steps }) => step && steps.includes(step));
  if (index === current) return progressAtStep[state];
  return index < current ? "done" : "waiting";
}

export function Pipeline({
  state,
  step,
}: {
  state: TaskState;
  step: Job["step"];
}) {
  return (
    <ol className="flex flex-col gap-2.5">
      {stages.map(({ name, work, character }, index) => {
        const progress = progressOf(index, state, step);
        return (
          <li
            key={name}
            aria-current={progress === "working" ? "step" : undefined}
            className="flex items-center gap-2.5"
          >
            <Character
              name={standIns[progress] ?? character}
              isAnimated={progress === "working"}
              className={cx("size-7", progress === "waiting" && "opacity-40")}
            />
            <span className="min-w-0 flex-1">
              <span
                className={cx(
                  "block text-body-medium",
                  progress === "waiting"
                    ? "text-text-secondary"
                    : "text-text-primary",
                )}
              >
                {name}
              </span>
              <span className="block text-caption-1-medium text-text-secondary">
                {work}
              </span>
            </span>
            {progress === "done" ? (
              <CheckIcon aria-label="Done" className="size-4 text-accent-500" />
            ) : (
              <span
                className={cx(
                  "text-caption-1-medium",
                  progress === "working"
                    ? "text-accent-500"
                    : "text-text-secondary",
                )}
              >
                {progressLabels[progress]}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
