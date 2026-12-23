"use client";

import { createContext, use } from "react";

/** What the crew does while someone fills in the form. */
export type Reaction =
  | "idle"
  | "reading"
  | "hiding"
  | "peeking"
  | "upset"
  | "cheering";

export const ReactionContext = createContext<(reaction: Reaction) => void>(
  () => {},
);
export const useReact = () => use(ReactionContext);
