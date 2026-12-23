"use client";

import {
  FolderPlusIcon,
  MessageCirclePlusIcon,
  SettingsIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent } from "react";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import { useProjects } from "@/modules/projects/client";
import { ProjectAvatar } from "@/modules/projects/ui";
import { taskPath, useTasks } from "@/modules/tasks/client";
import { useWorkspace } from "./workspace-context";

export function CommandMenu() {
  const router = useRouter();
  const { dialog, setDialog } = useWorkspace();
  const { data: tasks = [] } = useTasks();
  const { data: projects = [] } = useProjects();
  const isOpen = dialog === "commands";

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "k" || !(event.metaKey || event.ctrlKey)) return;
    event.preventDefault();
    setDialog(isOpen ? null : "commands");
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const go = (path: string) => {
    setDialog(null);
    router.push(path);
  };

  return (
    <CommandDialog
      open={isOpen}
      onOpenChange={() => setDialog(null)}
      title="Jump to"
      description="Search tasks and actions"
      className="top-[15%] sm:max-w-xl"
    >
      <Command>
        <CommandInput placeholder="Jump to a task or run a command" />
        <CommandList className="max-h-96">
          <CommandEmpty>No matches</CommandEmpty>
          <CommandGroup heading="Actions">
            <CommandItem onSelect={() => go("/")}>
              <MessageCirclePlusIcon />
              New conversation
            </CommandItem>
            <CommandItem onSelect={() => setDialog("add-project")}>
              <FolderPlusIcon />
              Add project
            </CommandItem>
            <CommandItem onSelect={() => go("/settings")}>
              <SettingsIcon />
              Settings and connections
            </CommandItem>
          </CommandGroup>
          <CommandGroup heading="Tasks">
            {tasks.map((task) => {
              const project = projects.find(({ id }) => id === task.projectId);
              return (
                <CommandItem
                  key={task.id}
                  value={`${task.title} ${project?.name} ${task.id}`}
                  onSelect={() => go(taskPath(task.id))}
                >
                  <ProjectAvatar
                    avatar={project?.avatar ?? ""}
                    className="size-5"
                  />
                  <span className="truncate">{task.title}</span>
                  <CommandShortcut className="shrink-0 tracking-normal">
                    {project?.name}
                  </CommandShortcut>
                </CommandItem>
              );
            })}
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
