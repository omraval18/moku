"use client";

import { type KeyboardEvent, type RefObject, useState } from "react";
import type { Agent } from "@/modules/agents/contract";

/** An `@` at the start of a word, up to the caret. */
const typed = /(?:^|\s)@([^\s@]*)$/;

/** Suggests agents while an `@name` is being typed. */
export function useMentions({
  agents,
  value,
  onChange,
  inputRef,
}: {
  agents: Agent[];
  value: string;
  onChange: (value: string) => void;
  inputRef: RefObject<HTMLTextAreaElement | null>;
}) {
  const [caret, setCaret] = useState(0);
  const [index, setIndex] = useState(0);
  const [closedAt, setClosedAt] = useState<number | null>(null);

  const query = value.slice(0, caret).match(typed)?.[1];
  const start = query === undefined ? -1 : caret - query.length - 1;
  const matches =
    query === undefined || closedAt === start
      ? []
      : agents.filter(({ name }) =>
          name.toLowerCase().includes(query.toLowerCase()),
        );
  const active = Math.min(index, matches.length - 1);

  const pick = (agent: Agent) => {
    const before = `${value.slice(0, start)}@${agent.name} `;
    onChange(before + value.slice(caret).trimStart());
    setCaret(before.length);
    setIndex(0);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(before.length, before.length);
    });
  };

  /** Returns whether the key was meant for the suggestions. */
  const onKeyDown = (event: KeyboardEvent) => {
    if (!matches.length || event.nativeEvent.isComposing) return false;
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) setIndex((active + step + matches.length) % matches.length);
    else if (event.key === "Enter" || event.key === "Tab") {
      pick(matches[active]);
    } else if (event.key === "Escape") setClosedAt(start);
    else return false;
    event.preventDefault();
    return true;
  };

  const onCaret = (position: number) => {
    setCaret(position);
    if (position < start || start < 0) setClosedAt(null);
  };

  return { matches, active, pick, onKeyDown, onCaret };
}
