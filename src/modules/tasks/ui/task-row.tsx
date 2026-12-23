"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useWorkingAgent } from "@/modules/agents/client";
import { AgentAvatar } from "@/modules/agents/ui";
import type { Project } from "@/modules/projects/contract";
import { ProjectAvatar } from "@/modules/projects/ui";
import { RelativeTime } from "@/shared/ui/relative-time";
import { cx } from "@/utils/cx";
import { taskPath } from "../client";
import type { Task } from "../contract";
import { PrNumber } from "./pull-request";
import { TaskMenu, TaskMenuButton } from "./task-menu";
import { TaskStateLabel } from "./task-state";

type ContentProps = {
  task: Task;
  project: Project | undefined;
  isActive: boolean;
};

export type TaskRowProps = ContentProps & {
  /** The pointer or focus reached the row: a chance to load it early. */
  onIntent: (id: string) => void;
  onSelect: () => void;
};

export function TaskRow({
  task,
  project,
  isActive,
  onIntent,
  onSelect,
}: TaskRowProps) {
  const Content = task.settledAt ? SettledContent : OpenContent;
  return (
    <TaskMenu task={task}>
      <div className="group/row relative">
        <Link
          href={taskPath(task.id)}
          aria-current={isActive ? "page" : undefined}
          onClick={onSelect}
          onPointerEnter={() => onIntent(task.id)}
          onFocus={() => onIntent(task.id)}
          className={cx(
            "flex items-center gap-2.5 rounded-xl px-2 text-caption-1-medium text-text-secondary outline-none",
            "transition-colors duration-150 hover:bg-background-tertiary-default/50",
            "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
            isActive &&
              "bg-background-tertiary-default hover:bg-background-tertiary-default",
          )}
        >
          <Content task={task} project={project} isActive={isActive} />
        </Link>
        <TaskMenuButton className="absolute end-1.5 top-1.5 opacity-0 focus-visible:opacity-100 group-hover/row:opacity-100 pointer-coarse:hidden" />
      </div>
    </TaskMenu>
  );
}

function OpenContent({ task, project, isActive }: ContentProps) {
  // A reply to the open conversation is read as it arrives.
  const isUnread = task.unread && !isActive;
  const agent = useWorkingAgent(task.id);
  return (
    <>
      <span className="relative my-3 shrink-0">
        <ProjectAvatar
          avatar={project?.avatar ?? ""}
          isAnimated={task.state === "running"}
          className="size-8"
        />
        {agent && (
          <span className="absolute -end-1.5 -bottom-1.5 rounded-full bg-sidebar p-0.5">
            <AgentAvatar avatar={agent.avatar} isWorking className="size-4.5" />
            <span className="sr-only">{agent.name} is working</span>
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex h-4 items-center gap-2">
          <span className="min-w-0 flex-1 truncate">{project?.name}</span>
          <Status>
            {task.state === "idle" ? (
              <RelativeTime iso={task.updatedAt} />
            ) : (
              <TaskStateLabel state={task.state} />
            )}
          </Status>
        </span>
        <span className="flex items-center gap-2">
          <span
            className={cx(
              "min-w-0 flex-1 truncate text-text-primary",
              isUnread ? "text-body-semibold" : "text-body-medium",
            )}
          >
            {task.title}
          </span>
          {task.job?.pr && <PrNumber pr={task.job.pr} />}
          {isUnread && (
            <span className="size-2 shrink-0 rounded-full bg-accent-500">
              <span className="sr-only">Unread</span>
            </span>
          )}
        </span>
      </span>
    </>
  );
}

function SettledContent({ task, project }: ContentProps) {
  return (
    <>
      <ProjectAvatar
        avatar={project?.avatar ?? ""}
        className="mx-1.5 my-2 size-5 opacity-50"
      />
      <span className="min-w-0 flex-1 truncate text-body-regular">
        <span className="sr-only">{project?.name}: </span>
        {task.title}
      </span>
      <Status>
        <RelativeTime iso={task.updatedAt} />
      </Status>
    </>
  );
}

/** Makes room for the row's menu button, which shows in the same corner. */
function Status({ children }: { children: ReactNode }) {
  return (
    <span className="flex shrink-0 items-center group-hover/row:opacity-0 group-has-[button:focus-visible]/row:opacity-0 pointer-coarse:opacity-100!">
      {children}
    </span>
  );
}
