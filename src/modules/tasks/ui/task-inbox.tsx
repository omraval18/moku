"use client";

import { AnimatePresence, motion } from "motion/react";
import { useProjects } from "@/modules/projects/client";
import { Art } from "@/shared/ui/art";
import { Notice } from "@/shared/ui/notice";
import { useTasks } from "../client";
import type { Task } from "../contract";
import { SettledSection } from "./settled-section";
import { TaskListSkeleton } from "./task-list-skeleton";
import { TaskRow, type TaskRowProps } from "./task-row";

type Props = Pick<TaskRowProps, "onIntent" | "onSelect"> & {
  search: string;
  activeId: string | undefined;
};

/** Every task of every project, open ones first and settled ones folded below. */
export function TaskInbox({ search, activeId, ...events }: Props) {
  const tasks = useTasks();
  const projects = useProjects();

  if (tasks.isPending || projects.isPending) return <TaskListSkeleton />;
  if (!tasks.data || !projects.data) {
    return (
      <Notice
        title="Can't load your tasks"
        description={(tasks.error ?? projects.error)?.message}
        action={{
          label: "Try again",
          onClick: () => {
            tasks.refetch();
            projects.refetch();
          },
        }}
      />
    );
  }

  const byId = new Map(projects.data.map((project) => [project.id, project]));
  const query = search.trim().toLowerCase();
  const matches = tasks.data.filter((task) =>
    `${task.title} ${byId.get(task.projectId)?.name}`
      .toLowerCase()
      .includes(query),
  );
  if (matches.length === 0) {
    return query ? (
      <Notice title="No matches" description={`Nothing for “${search}”.`} />
    ) : (
      <Notice
        title="Nothing here yet"
        media={
          <Art src="/brand/crew-nap.svg" className="size-36 rounded-3xl" />
        }
        description="Start a conversation, or let a night run fill this up."
      />
    );
  }

  const renderRows = (rows: Task[]) => (
    <ul className="flex flex-col gap-0.5">
      <AnimatePresence initial={false} mode="popLayout">
        {rows.map((task) => (
          <motion.li
            key={task.id}
            layout="position"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={{
              type: "spring",
              stiffness: 520,
              damping: 42,
              mass: 0.7,
            }}
          >
            <TaskRow
              task={task}
              project={byId.get(task.projectId)}
              isActive={task.id === activeId}
              {...events}
            />
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
  const settled = matches.filter((task) => task.settledAt);

  return (
    <nav aria-label="Tasks" className="flex flex-col gap-3">
      {renderRows(matches.filter((task) => !task.settledAt))}
      {settled.length > 0 && (
        <SettledSection count={settled.length}>
          {renderRows(settled)}
        </SettledSection>
      )}
    </nav>
  );
}
