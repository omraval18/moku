"use client";

import { useCallback, useRef, useState } from "react";
import type { Reaction } from "./reaction";

const upsetMs = 1_100;

/** An upset crew needs a moment, and a cheering one stays that way. */
export function useReaction() {
  const [reaction, setReaction] = useState<Reaction>("idle");
  const upsetUntil = useRef(0);
  const later = useRef<ReturnType<typeof setTimeout>>(undefined);

  const react = useCallback((next: Reaction) => {
    clearTimeout(later.current);
    const set = () => setReaction((now) => (now === "cheering" ? now : next));
    if (next === "upset") upsetUntil.current = Date.now() + upsetMs;
    const wait = upsetUntil.current - Date.now();
    if (next === "upset" || next === "cheering" || wait <= 0) set();
    else later.current = setTimeout(set, wait);
  }, []);

  return { reaction, react };
}
