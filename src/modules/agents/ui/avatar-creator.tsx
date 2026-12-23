"use client";

import { useId } from "react";
import { characters } from "@/shared/ui/character";
import { cx } from "@/utils/cx";
import { type AgentAvatar as Avatar, moods } from "../contract";
import { AgentAvatar } from "./agent-avatar";
import { faces } from "./avatar-art";
import { Choice } from "./choice";

const colors = {
  Orange: "#ff9f1c",
  Red: "#ff5a36",
  Pink: "#ff8ac9",
  Purple: "#a99bff",
  Blue: "#4fa8ff",
  Ice: "#c9f2ff",
  Mint: "#5cd6b0",
  Lime: "#d6ff2e",
  Yellow: "#f7d312",
  White: "#ffffff",
};

/** Moods around the agent, then its shape and its colour. */
export function AvatarCreator({
  value,
  onChange,
}: {
  value: Avatar;
  onChange: (avatar: Avatar) => void;
}) {
  const id = useId();
  const color = value.color.toLowerCase();
  const isCustom = !Object.values(colors).includes(color);

  return (
    <div className="flex flex-col items-center gap-4">
      <fieldset>
        <legend className="sr-only">Mood</legend>
        {/* Browsers do not size a fieldset's children by its height. */}
        <div className="relative size-68">
          <AgentAvatar
            avatar={value}
            className="absolute inset-0 m-auto size-32"
          />
          {moods.map((mood, index) => {
            const angle = (index / moods.length) * 2 * Math.PI - Math.PI / 2;
            return (
              <Choice
                key={mood}
                name={`${id}-mood`}
                label={mood}
                checked={value.mood === mood}
                onPick={() => onChange({ ...value, mood })}
                className="absolute size-10 -translate-1/2 rounded-full"
                style={{
                  left: `${(50 + 42 * Math.cos(angle)).toFixed(2)}%`,
                  top: `${(50 + 42 * Math.sin(angle)).toFixed(2)}%`,
                }}
              >
                <svg viewBox="0 0 100 100" aria-hidden="true" style={{ color }}>
                  <circle cx="50" cy="50" r="50" fill="currentColor" />
                  <g transform="translate(50 50) translate(-50 -48)">
                    {faces[mood]}
                  </g>
                </svg>
              </Choice>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="grid grid-cols-6 gap-x-4 gap-y-3">
        <legend className="sr-only">Shape</legend>
        {characters.map((shape) => (
          <Choice
            key={shape}
            name={`${id}-shape`}
            label={shape}
            checked={value.shape === shape}
            onPick={() => onChange({ ...value, shape })}
            className="rounded-xl p-0.5"
          >
            <AgentAvatar avatar={{ ...value, shape }} className="size-9" />
          </Choice>
        ))}
      </fieldset>

      <fieldset className="flex max-w-full flex-wrap justify-center gap-1.5 rounded-2xl bg-background-tertiary-default p-2">
        <legend className="sr-only">Colour</legend>
        {Object.entries(colors).map(([name, hex]) => (
          <Choice
            key={hex}
            name={`${id}-color`}
            label={name}
            checked={color === hex}
            onPick={() => onChange({ ...value, color: hex })}
            className="size-6 rounded-full"
          >
            <span
              className="block size-full rounded-full"
              style={{ background: hex }}
            />
          </Choice>
        ))}
        <label
          title="Your own colour"
          className={cx(
            "size-6 cursor-pointer overflow-hidden rounded-full bg-conic/decreasing from-accent-500 via-text-error-primary to-accent-500 outline-2 outline-transparent outline-offset-2 has-focus-visible:outline-ring",
            isCustom && "outline-foreground",
          )}
        >
          <input
            type="color"
            aria-label="Your own colour"
            value={value.color}
            onChange={(event) =>
              onChange({ ...value, color: event.target.value })
            }
            className="size-full cursor-pointer opacity-0"
          />
        </label>
      </fieldset>
    </div>
  );
}
