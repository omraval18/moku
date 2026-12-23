"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useSendMessage } from "@/modules/conversation/client";
import { Conversation } from "@/modules/conversation/ui";
import { useProjects } from "@/modules/projects/client";
import { ProjectTile } from "@/modules/projects/ui";
import { useTasks, useUpdateTask } from "@/modules/tasks/client";
import type { Task } from "@/modules/tasks/contract";
import { TaskMenu, TaskMenuButton } from "@/modules/tasks/ui";
import { Notice } from "@/shared/ui/notice";
import { DetailsPanel } from "./details-panel";
import { ProjectHero } from "./project-hero";
import { Screen } from "./screen";
import { ScreenSkeleton } from "./screen-skeleton";
import { useWorkspace } from "./workspace-context";

export function TaskScreen() {
  const { taskId } = useParams<{ taskId: string }>();
  const router = useRouter();
  const threadId = useSearchParams().get("thread") ?? undefined;
  const { setSheetOpen } = useWorkspace().details;
  const tasks = useTasks();
  const projects = useProjects();
  const task = tasks.data?.find(({ id }) => id === taskId);
  const project = projects.data?.find(({ id }) => id === task?.projectId);

  const send = useSendMessage();

  useMarkRead(task);

  if (tasks.isPending || projects.isPending) return <ScreenSkeleton />;
  if (!task || !project) {
    const error = tasks.error ?? projects.error;
    return (
      <Screen title={null}>
        <Notice
          title={error ? "Can't load this task" : "This task is gone"}
          description={error?.message ?? "It was deleted, or the link is old."}
          action={{
            label: "New conversation",
            onClick: () => router.push("/"),
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen
      title={
        <div className="flex min-w-0 items-center gap-2">
          <ProjectTile project={project} className="size-7" />
          <h1 className="truncate text-body-medium text-text-primary">
            {task.title}
          </h1>
        </div>
      }
      actions={
        <TaskMenu task={task}>
          <TaskMenuButton />
        </TaskMenu>
      }
      details={
        <DetailsPanel
          project={project}
          task={task}
          threadId={threadId}
          onOpenThread={() => setSheetOpen(false)}
        />
      }
    >
      <Conversation
        key={threadId ?? task.id}
        taskId={task.id}
        threadId={threadId}
        isLive={task.state === "running"}
        project={project}
        empty={
          <ProjectHero
            project={project}
            onFix={(request) => send(task.id, request)}
          />
        }
      />
    </Screen>
  );
}

function useMarkRead(task: Task | undefined) {
  const { mutate, isError } = useUpdateTask();
  const unreadId = task?.unread && !isError ? task.id : undefined;
  useEffect(() => {
    if (unreadId) mutate({ id: unreadId, unread: false });
  }, [unreadId, mutate]);
}
