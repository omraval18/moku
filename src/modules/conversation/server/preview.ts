import type { MokuMessage } from "../contract";

export const textOf = (message: MokuMessage) =>
  message.parts
    .flatMap((part) => (part.type === "text" ? part.text : []))
    .join("\n");

/** One line of plain text for the inbox. */
export const toPreview = (message: MokuMessage) =>
  textOf(message)
    .replace(/^#+\s|[*`]/gm, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160) || "Stopped before an answer";
