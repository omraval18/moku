"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useSendMessage } from "@/modules/conversation/client";
import { Composer } from "@/modules/conversation/ui";
import { useProjects } from "@/modules/projects/client";
import { ProjectSelect } from "@/modules/projects/ui";
import {
  taskPath,
  titleFrom,
  useCreateTask,
  useTasks,
} from "@/modules/tasks/client";
import { Art } from "@/shared/ui/art";
import { Notice } from "@/shared/ui/notice";
import { DetailsPanel } from "./details-panel";
import { ProjectHero } from "./project-hero";
import { Screen } from "./screen";
import { ScreenSkeleton } from "./screen-skeleton";
import { useWorkspace } from "./workspace-context";

/** `?project=` and `?draft=` fill it in, so a notification can link to a question. */
export function NewTaskScreen() {
  const query = useSearchParams();
  return (
    <NewTask
      key={query.toString()}
      wantedId={query.get("project") ?? undefined}
      firstDraft={query.get("draft") ?? ""}
    />
  );
}

type Props = { wantedId?: string; firstDraft: string };

function NewTask({ wantedId, firstDraft }: Props) {
  const router = useRouter();
  const [draft, setDraft] = useState(firstDraft);
  const { projectId, setProjectId, setDialog } = useWorkspace();
  const projects = useProjects();
  const tasks = useTasks();
  const createTask = useCreateTask();
  const send = useSendMessage();

  useEffect(() => {
    if (wantedId) setProjectId(wantedId);
  }, [wantedId, setProjectId]);

  if (projects.isPending || tasks.isPending) return <ScreenSkeleton />;
  if (!projects.data) {
    return (
      <Screen title={null}>
        <Notice
          title="Can't load your projects"
          description={projects.error.message}
          action={{ label: "Try again", onClick: () => projects.refetch() }}
        />
      </Screen>
    );
  }

  const lastUsedId = tasks.data?.[0]?.projectId;
  const find = (wanted?: string) =>
    projects.data.find(({ id }) => id === wanted);
  const project = find(projectId) ?? find(lastUsedId) ?? projects.data[0];
  if (!project) {
    return (
      <Screen title={null}>
        <Notice
          media={
            <Art src="/brand/crew-scout.svg" className="size-40 rounded-3xl" />
          }
          title="Point Moku at a repo"
          description="Add a project to start your first conversation."
          action={{
            label: "Add project",
            onClick: () => setDialog("add-project"),
          }}
        />
      </Screen>
    );
  }

  const start = (text: string) =>
    createTask.mutate(
      { projectId: project.id, title: titleFrom(text) },
      {
        onSuccess: (task) => {
          send(task.id, text);
          setDraft("");
          router.push(taskPath(task.id));
        },
        onError: (error) =>
          toast.error("Couldn't start the conversation", {
            description: error.message,
          }),
      },
    );

  return (
    <Screen
      title={
        <h1 className="text-body-medium text-text-primary">New conversation</h1>
      }
      details={<DetailsPanel project={project} />}
    >
      <ProjectHero project={project} />
      <div className="mx-auto w-full max-w-188 p-2 pt-0">
        <Composer
          projectId={project.id}
          placeholder={`Message the crew about ${project.name}`}
          value={draft}
          onChange={setDraft}
          onSubmit={start}
          isDisabled={createTask.isPending}
        >
          <ProjectSelect
            projects={projects.data}
            value={project}
            onChange={setProjectId}
          />
        </Composer>
      </div>
    </Screen>
  );
}
