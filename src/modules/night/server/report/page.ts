import "server-only";
import type { NightJob } from "@/modules/night/contract";
import { count, dateTime, duration, plural } from "./format";
import { html } from "./html";
import type { NightRecord } from "./load";
import { lineRow, needsYouRow, readyRow, section, type View } from "./sections";
import { style } from "./style";

/** The morning report. Every number is counted here from `state/`. */
export function renderPage(
  { night, queue, lines }: NightRecord,
  avatars: string,
) {
  const repo = /^[\w.-]+\/[\w.-]+$/.test(night?.repo ?? "")
    ? night?.repo
    : null;
  const files = new Map(queue.map((job) => [job.id, job.file]));
  const view: View = {
    file: (id) => (id ? (files.get(id) ?? id) : null),
    pr: (job: NightJob) =>
      job.pr === null || !repo
        ? null
        : html`<a href="https://github.com/${repo}/pull/${job.pr}">#${job.pr}</a>`,
  };
  const ready = queue.filter((job) => job.state === "ready");
  const needsYou = queue.filter(
    (job) => job.state === "needs_you" || job.state === "skipped",
  );
  const open = queue.length - ready.length - needsYou.length;
  const tokens = queue.reduce((sum, job) => sum + job.tokens, 0);
  const last = lines.findLast(
    (line) => line.step === "stopped" || line.step === "ended",
  );
  const headline = `${plural(ready.length, "PR")} ready, ${count(needsYou.length)} ${needsYou.length === 1 ? "needs" : "need"} you`;
  const [first, latest] = [lines[0], lines.at(-1)];
  const failures = lines.filter((line) =>
    ["retry", "needs_you", "stopped"].includes(line.step),
  );
  const resumes = lines.filter((line) => line.step === "resume");
  const timeline = lines.filter(
    (line) => !line.message.startsWith("started, try"),
  );

  return html`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Moku night report</title>
<style>${style}${avatars}</style></head><body>
<p class="quiet">Moku night report${night && ` · ${night.repo}`}</p>
<h1>${headline}</h1>
<p class="quiet">${first && latest && `${dateTime(first.t)} to ${dateTime(latest.t)} (${duration(first.t, latest.t)}) · `}${plural(queue.length, "job")}${open > 0 && `, ${count(open)} not finished`} · ${count(tokens)} tokens</p>
${last?.step === "stopped" && html`<p class="stopped error">The night stopped early: ${last.message}</p>`}
${section(
  "Needs you",
  needsYou.map((job) => needsYouRow(job, view)),
  "Nothing needs you.",
)}
${section(
  "PRs ready",
  ready.map((job) => readyRow(job, view)),
  "No PR is ready.",
)}
${section(
  "Failures",
  failures.map((line) => lineRow(line, view)),
  "No failures.",
)}
${section(
  `Resumes (${resumes.length})`,
  resumes.map((line) => lineRow(line, view)),
  "The engine was never interrupted.",
)}
${section(
  "Timeline",
  timeline.map((line) => lineRow(line, view)),
  "The log is empty.",
)}
</body></html>
`.text;
}
