import type { LogLine } from "@/modules/night/contract";

const limit = 5;

/** The reason, if the last 5 jobs that ended all failed for it. */
export function repeatedFailure(lines: LogLine[]) {
  const since = lines.findLastIndex(
    (line) => line.step === "started" || line.step === "stopped",
  );
  const ended = lines
    .slice(since + 1)
    .filter((line) => line.step === "ready" || line.step === "needs_you")
    .slice(-limit);
  const reason = ended[0]?.message.split("\n")[0];
  const same = ended.every(
    (line) =>
      line.step === "needs_you" && line.message.split("\n")[0] === reason,
  );
  return ended.length === limit && same ? reason : null;
}
