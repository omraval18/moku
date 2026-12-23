"use client";

import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  EllipsisIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { taskPath, useDeleteTask, useUpdateTask } from "../client";
import type { Task } from "../contract";
import { DeleteDialog } from "./delete-dialog";
import { RenameDialog } from "./rename-dialog";

/** Gives its children the task's context menu. `TaskMenuButton` opens it too. */
export function TaskMenu({
  task,
  children,
}: {
  task: Task;
  children: ReactNode;
}) {
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  const { mutate: update } = useUpdateTask();
  const { mutate: remove } = useDeleteTask();
  const pathname = usePathname();
  const router = useRouter();
  const closeDialog = () => setDialog(null);
  const isSettled = task.settledAt !== null;

  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger>{children}</ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem
            onClick={() => update({ id: task.id, settled: !isSettled })}
          >
            {isSettled ? <ArchiveRestoreIcon /> : <ArchiveIcon />}
            {isSettled ? "Move to inbox" : "Settle"}
          </ContextMenuItem>
          <ContextMenuItem onClick={() => setDialog("rename")}>
            <PencilIcon />
            Rename
          </ContextMenuItem>
          <ContextMenuItem
            variant="destructive"
            onClick={() => setDialog("delete")}
          >
            <Trash2Icon />
            Delete
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <RenameDialog
        isOpen={dialog === "rename"}
        onOpenChange={closeDialog}
        title={task.title}
        onRename={(title) => update({ id: task.id, title })}
      />
      <DeleteDialog
        isOpen={dialog === "delete"}
        onOpenChange={closeDialog}
        title={task.title}
        onDelete={() => {
          closeDialog();
          if (pathname === taskPath(task.id)) router.push("/");
          remove(task.id);
        }}
      />
    </>
  );
}

export function TaskMenuButton({ className }: { className?: string }) {
  return (
    <Button
      variant="ghost"
      size="icon-xs"
      aria-label="Task actions"
      aria-haspopup="menu"
      className={className}
      onClick={({ currentTarget }) => {
        const { left, bottom } = currentTarget.getBoundingClientRect();
        currentTarget.dispatchEvent(
          new MouseEvent("contextmenu", {
            bubbles: true,
            cancelable: true,
            clientX: left,
            clientY: bottom,
          }),
        );
      }}
    >
      <EllipsisIcon />
    </Button>
  );
}
