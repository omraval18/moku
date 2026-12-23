import { ExternalLinkIcon } from "lucide-react";
import { CrewCard } from "@/modules/agents/ui";
import { SetupCard } from "@/modules/code/ui";
import { ThreadsCard } from "@/modules/conversation/ui";
import { PullsCard } from "@/modules/github/ui";
import type { Project } from "@/modules/projects/contract";
import { ProjectTile } from "@/modules/projects/ui";
import { ScanStep } from "@/modules/sonar/ui";
import type { Task } from "@/modules/tasks/contract";
import { JobDetails, TaskStateLabel } from "@/modules/tasks/ui";
import { FactCard, FactRow } from "@/shared/ui/fact-card";
import { useReviewPull } from "./use-review-pull";
import { useStartConversation } from "./use-start-conversation";

const dateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

export function DetailsPanel({
  project,
  task,
  threadId,
  onOpenThread,
}: {
  project: Project;
  task?: Task;
  /** The thread that is open. */
  threadId?: string;
  onOpenThread?: () => void;
}) {
  const { start } = useStartConversation();
  const review = useReviewPull(project.id);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-1 pt-6 pb-4 text-center">
        <ProjectTile project={project} className="mb-3 size-16" />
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
      {task && (
        <ThreadsCard taskId={task.id} openId={threadId} onOpen={onOpenThread} />
      )}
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
      <SetupCard projectId={project.id}>
        <ScanStep
          projectId={project.id}
          onFix={(request) => start(project.id, request)}
        />
      </SetupCard>
      <PullsCard projectId={project.id} repo={project.repo} onReview={review} />
      <CrewCard projectId={project.id} />
      {task?.job && (
        <JobDetails job={task.job} state={task.state} repo={project.repo} />
      )}
    </div>
  );
}
