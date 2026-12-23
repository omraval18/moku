import "server-only";
import type { LogLine, NightJob } from "@/modules/night/contract";
import { count, plural, time } from "./format";
import { type Html, html } from "./html";

export type View = {
  pr: (job: NightJob) => Html | null;
  file: (id: string | null) => string | null;
};

const avatar = (agent: string) =>
  html`<span class="av av-${agent}" aria-hidden="true"></span>`;

export function section(title: string, rows: Html[], empty: string) {
  return html`<h2>${title}</h2>
${rows.length ? html`<ul>${rows}</ul>` : html`<p class="quiet">${empty}</p>`}`;
}

export function needsYouRow(job: NightJob, view: View) {
  return html`<li>${avatar("needs-you")}<div><p>${job.file} ${view.pr(job)}</p>
<p class="error">${job.lastError ?? "Skipped"}</p>
<p class="quiet">${plural(job.issues.length, "issue")}, ${count(job.tokens)} tokens</p></div></li>`;
}

export function readyRow(job: NightJob, view: View) {
  return html`<li>${avatar("clerk")}<div><p>${job.file} ${view.pr(job)}</p>
<p class="quiet">PR ready. ${plural(job.issues.length, "issue")}, ${job.try} ${job.try === 1 ? "try" : "tries"}, ${count(job.tokens)} tokens</p></div></li>`;
}

export function lineRow(line: LogLine, view: View) {
  const file = view.file(line.job);
  const failed = ["retry", "needs_you", "stopped"].includes(line.step);
  return html`<li>${avatar(line.agent)}<div>
<p class="quiet">${time(line.t)} · ${line.agent} · ${line.step}${file && ` · ${file}`}</p>
<p${failed && html` class="error"`}>${line.message}</p></div></li>`;
}
