"use client";

import { createContext, useContext, useState } from "react";
import { useMediaQuery } from "@/shared/ui/use-media-query";

export type WorkspaceDialog = "commands" | "add-project" | "plans" | null;

/** What the sidebar, the screens and the dialogs share. */
export function useWorkspaceState() {
  const [dialog, setDialog] = useState<WorkspaceDialog>(null);
  /** The project a new conversation starts in, once one was picked. */
  const [projectId, setProjectId] = useState<string>();
  return { dialog, setDialog, projectId, setProjectId, details: useDetails() };
}

/** Docked beside the conversation when there is room, else a sheet over it. */
function useDetails() {
  const isDocked = useMediaQuery("(min-width: 1024px)");
  const [dockOpen, setDockOpen] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  return {
    dockOpen,
    sheetOpen: sheetOpen && !isDocked,
    setSheetOpen,
    toggle: () =>
      isDocked ? setDockOpen(!dockOpen) : setSheetOpen(!sheetOpen),
  };
}

export const WorkspaceContext = createContext<ReturnType<
  typeof useWorkspaceState
> | null>(null);

export function useWorkspace() {
  const workspace = useContext(WorkspaceContext);
  if (!workspace) throw new Error("useWorkspace needs a Workspace around it");
  return workspace;
}
