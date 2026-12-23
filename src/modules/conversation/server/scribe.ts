import type { UIMessageStreamWriter } from "ai";
import type { MokuMessage, Report, Step, Working } from "../contract";

/** Writes a turn into the reply, with texts and steps in the order they came. */
export function scribeFor(writer: UIMessageStreamWriter<MokuMessage>) {
  let texts = 0;
  let open: string | undefined;
  const parts: MokuMessage["parts"] = [];
  let isNew = false;
  const put = (part: MokuMessage["parts"][number]) => {
    const isSame = (old: typeof part) =>
      "id" in old &&
      "id" in part &&
      old.type === part.type &&
      old.id === part.id;
    const at = parts.findIndex(isSame);
    if (at < 0) parts.push(part);
    else parts[at] = part;
    isNew = true;
  };
  const closeText = () => {
    if (open) writer.write({ type: "text-end", id: open });
    open = undefined;
  };
  return {
    onText(delta: string) {
      if (!open) {
        if (!delta.trim()) return;
        open = `text-${texts++}`;
        writer.write({ type: "text-start", id: open });
        parts.push({ type: "text", text: "" });
      }
      const text = parts.findLast((part) => part.type === "text");
      if (text) text.text += delta;
      isNew = true;
      writer.write({ type: "text-delta", id: open, delta });
    },
    onStep(id: string, data: Step) {
      if (!data.reportId) closeText();
      put({ type: "data-step", id, data });
      writer.write({ type: "data-step", id, data });
    },
    onReport(id: string, data: Report) {
      closeText();
      const part = { type: "data-report", id, data: { ...data } } as const;
      put(part);
      writer.write(part);
    },
    onWorking: (data: Working) =>
      writer.write({ type: "data-working", data, transient: true }),
    end: closeText,
    /** Everything so far, when there is more than at the last call. */
    news() {
      if (!isNew) return null;
      isNew = false;
      return structuredClone(parts);
    },
  };
}

/** A stopped reply is still marked as running. Once stored, it no longer is. */
export const finished = (reply: MokuMessage): MokuMessage => ({
  ...reply,
  metadata: reply.metadata && {
    ...reply.metadata,
    endedAt: new Date().toISOString(),
  },
  parts: reply.parts.map((part) => {
    if (part.type === "text") return { ...part, state: "done" };
    if (part.type === "data-step" && part.data.state === "running") {
      return { ...part, data: { ...part.data, state: "stopped" } };
    }
    return part;
  }),
});
