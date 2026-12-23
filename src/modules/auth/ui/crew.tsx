import type { CSSProperties } from "react";
import type { AgentAvatar as Avatar } from "@/modules/agents/contract";
import { AgentAvatar } from "@/modules/agents/ui";
import { cx } from "@/utils/cx";
import type { Reaction } from "./reaction";

type Row = { members: Avatar[]; className: string };

/** From the back to the front. A phone has room for the front row only. */
const rows: Row[] = [
  {
    className: "bottom-[33cqw] max-lg:hidden",
    members: [
      { shape: "deps", mood: "happy", color: "#4da3ff" },
      { shape: "nap", mood: "sleepy", color: "#cbbdff" },
      { shape: "docs", mood: "wow", color: "#ffffff" },
    ],
  },
  {
    className: "bottom-[14cqw] max-lg:hidden",
    members: [
      { shape: "spooky", mood: "neutral", color: "#c8f1ff" },
      { shape: "judge", mood: "cool", color: "#ffd21f" },
      { shape: "bloom", mood: "love", color: "#ffbfe9" },
      { shape: "clerk", mood: "wink", color: "#00c48c" },
    ],
  },
  {
    className: "-bottom-[9cqw] lg:-bottom-[5cqw]",
    members: [
      { shape: "guard", mood: "happy", color: "#ff8ac9" },
      { shape: "scout", mood: "neutral", color: "#ff9f1c" },
      { shape: "tester", mood: "wink", color: "#d6ff2e" },
      { shape: "fixer", mood: "tongue", color: "#ff5a36" },
    ],
  },
];

function moodFor(reaction: Reaction, own: Avatar["mood"], index: number) {
  if (reaction === "reading") return own === "cool" ? own : "neutral";
  if (reaction === "hiding") return "sleepy";
  // Someone always looks.
  if (reaction === "peeking") return index % 3 === 1 ? "wow" : "sleepy";
  if (reaction === "upset") return index % 2 ? "dizzy" : "sad";
  if (reaction === "cheering") return index % 2 ? "love" : "happy";
  return own;
}

/** A class photo. Decorative: every state is also in words on the form. */
export function Crew({ reaction }: { reaction: Reaction }) {
  return (
    <div
      aria-hidden
      className={cx(
        "absolute inset-0",
        reaction === "upset" && "motion-safe:animate-crew-shake",
      )}
    >
      {rows.map(({ members, className }, depth) => (
        <div
          key={className}
          className={cx("absolute inset-x-0 flex justify-center", className)}
        >
          {members.map(({ shape, mood, color }, place) => {
            const index = depth * 3 + place;
            const now = moodFor(reaction, mood, index);
            return (
              <div
                key={shape}
                style={{ "--i": index } as CSSProperties}
                className="-mx-[1.5cqw] motion-safe:animate-crew-rise"
              >
                <div
                  className={cx(
                    "origin-bottom motion-safe:animate-crew-breathe",
                    reaction === "cheering" && "motion-safe:animate-crew-hop",
                  )}
                >
                  <AgentAvatar
                    avatar={{ shape, color, mood: now }}
                    className="size-[27cqw]"
                  />
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
