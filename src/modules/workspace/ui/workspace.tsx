"use client";

import { useRouter } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { PlansDialog } from "@/modules/accounts/ui";
import { NotificationListener } from "@/modules/notifications/ui";
import { AddProjectDialog } from "@/modules/projects/ui";
import { AppSidebar } from "./app-sidebar";
import { CommandMenu } from "./command-menu";
import { useWorkspaceState, WorkspaceContext } from "./workspace-context";

/** The shell every screen lives in. It stays mounted across navigation. */
export function Workspace({ children }: { children: ReactNode }) {
  const router = useRouter();
  const workspace = useWorkspaceState();
  const { dialog, setDialog, setProjectId } = workspace;

  return (
    <WorkspaceContext value={workspace}>
      <SidebarProvider
        className="h-svh"
        style={{ "--sidebar-width": "20rem" } as CSSProperties}
      >
        <AppSidebar />
        <div className="flex min-w-0 flex-1 md:py-2 md:pe-2">{children}</div>
      </SidebarProvider>
      <CommandMenu />
      <NotificationListener />
      <PlansDialog
        isOpen={dialog === "plans"}
        onOpenChange={() => setDialog(null)}
      />
      <AddProjectDialog
        isOpen={dialog === "add-project"}
        onOpenChange={() => setDialog(null)}
        onCreated={(project) => {
          setDialog(null);
          setProjectId(project.id);
          router.push("/");
        }}
      />
    </WorkspaceContext>
  );
}
