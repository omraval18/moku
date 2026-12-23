import { ExternalLinkIcon } from "lucide-react";
import { CrewCard } from "@/modules/agents/ui";
import { PullsCard } from "@/modules/github/ui";
import type { Project } from "@/modules/projects/contract";
import { ProjectAvatar } from "@/modules/projects/ui";
import type { Task } from "@/modules/tasks/contract";
import { JobDetails, TaskStateLabel } from "@/modules/tasks/ui";
import { FactCard, FactRow } from "@/shared/ui/fact-card";

const dateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

export function DetailsPanel({
  project,
  task,
}: {
  project: Project;
  task?: Task;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-1 pt-6 pb-4 text-center">
        <ProjectAvatar
          avatar={project.avatar}
          isAnimated
          className="mb-3 size-32"
        />
        <h2 className="wrap-anywhere text-headline-semibold text-text-primary">
          {project.name}
        </h2>
        <a
          href={`https://github.com/${project.repo}`}
          target="_blank"
          rel="noreferrer"
          className="wrap-anywhere inline-flex items-center gap-1 rounded-sm text-body-2-regular text-text-secondary outline-none transition-colors duration-150 hover:text-text-primary focus-visible:ring-2 focus-visible:ring-ring"
        >
          {project.repo}
          <ExternalLinkIcon className="size-3 shrink-0" aria-hidden />
        </a>
      </div>
      <FactCard>
        {task && task.state !== "idle" && (
          <FactRow label="State">
            <TaskStateLabel state={task.state} />
          </FactRow>
        )}
        <FactRow label={task ? "Started" : "Added"}>
          {dateFormat.format(new Date((task ?? project).createdAt))}
        </FactRow>
      </FactCard>
      <PullsCard projectId={project.id} repo={project.repo} />
      <CrewCard projectId={project.id} />
      {task?.job && (
        <JobDetails job={task.job} state={task.state} repo={project.repo} />
      )}
    </div>
  );
}
