import type { MokuMessage, Report } from "../contract";
import type { StepItem } from "./step-list";

/** A reply in reading order, with neighbouring steps as one list. */
export type Block =
  | { type: "text"; key: string; text: string }
  | { type: "steps"; key: string; items: StepItem[] }
  | { type: "report"; key: string; report: Report; items: StepItem[] };

export function blocksOf({ parts }: MokuMessage): Block[] {
  const blocks: Block[] = [];
  parts.forEach((part, index) => {
    const key = String(index);
    if (part.type === "text" && part.text.trim()) {
      blocks.push({ type: "text", key, text: part.text });
    } else if (part.type === "data-report") {
      blocks.push({
        type: "report",
        key: part.id ?? key,
        report: part.data,
        items: [],
      });
    } else if (part.type === "data-step") {
      const item = { id: part.id ?? key, step: part.data };
      const { reportId } = part.data;
      const last = blocks.at(-1);
      const home = reportId
        ? blocks.find((b) => b.type === "report" && b.key === reportId)
        : last;
      if (home && home.type !== "text" && (reportId || home.type === "steps")) {
        home.items.push(item);
      } else {
        blocks.push({ type: "steps", key, items: [item] });
      }
    }
  });
  return blocks;
}
