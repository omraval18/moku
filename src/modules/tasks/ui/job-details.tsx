import { FactCard, FactRow } from "@/shared/ui/fact-card";
import type { Job, TaskState } from "../contract";
import { Pipeline } from "./pipeline";
import { prUrl } from "./pull-request";

const MAX_TRIES = 3;

export function JobDetails({
  job,
  state,
  repo,
}: {
  job: Job;
  state: TaskState;
  repo: string;
}) {
  return (
    <>
      <FactCard>
        <FactRow label="File" mono>
          {job.file}
        </FactRow>
        <FactRow label="Branch" mono>
          {job.branch}
        </FactRow>
        <FactRow label="Try">
          {job.try} of {MAX_TRIES}
        </FactRow>
        {job.pr && (
          <FactRow label={state === "ready" ? "PR ready" : "PR"}>
            <a
              href={prUrl(repo, job.pr)}
              target="_blank"
              rel="noreferrer"
              className="rounded-sm text-accent-500 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              #{job.pr}
            </a>
          </FactRow>
        )}
      </FactCard>
      <FactCard title="Pipeline">
        <div className="py-3">
          <Pipeline state={state} step={job.step} />
        </div>
      </FactCard>
      <FactCard title={`Issues (${job.issues.length})`}>
        <ul className="flex flex-col gap-1.5 py-3 text-body-2-regular text-text-primary">
          {job.issues.map((issue) => (
            <li key={issue} className="wrap-anywhere">
              {issue}
            </li>
          ))}
        </ul>
      </FactCard>
      {job.lastError && (
        <FactCard title="Last error">
          <p className="wrap-anywhere whitespace-pre-wrap py-3 font-mono text-text-error-primary text-xs">
            {job.lastError}
          </p>
        </FactCard>
      )}
    </>
  );
}
