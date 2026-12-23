import { Character, type CharacterName } from "@/shared/ui/character";
import { cx } from "@/utils/cx";
import type { TaskState } from "../contract";

type ShownState = Exclude<TaskState, "idle">;

const signs: Record<
  ShownState,
  { label: string; tone: string; character?: CharacterName }
> = {
  queued: { label: "Queued", tone: "text-text-secondary", character: "nap" },
  running: { label: "Running", tone: "text-accent-500" },
  ready: { label: "Ready", tone: "text-accent-500", character: "clerk" },
  needs_you: {
    label: "Needs you",
    tone: "text-status-orange-text",
    character: "oops",
  },
  skipped: {
    label: "Skipped",
    tone: "text-text-secondary",
    character: "guard",
  },
};

export function TaskStateLabel({ state }: { state: ShownState }) {
  const { label, tone, character } = signs[state];
  return (
    <span className={cx("inline-flex items-center gap-1", tone)}>
      {character && <Character name={character} className="size-4" />}
      {label}
    </span>
  );
}
