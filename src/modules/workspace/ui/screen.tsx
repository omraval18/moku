"use client";

import { PanelRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { NotificationsBell } from "@/modules/notifications/ui";
import { useWorkspace } from "./workspace-context";

/** The conversation panel with its header, and the details beside or over it. */
export function Screen({
  title,
  actions,
  details,
  children,
}: {
  title: ReactNode;
  actions?: ReactNode;
  details?: ReactNode;
  children: ReactNode;
}) {
  const { dockOpen, sheetOpen, setSheetOpen, toggle } = useWorkspace().details;

  return (
    <div className="flex min-w-0 flex-1 gap-2">
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-sidebar md:rounded-3xl md:ring-1 md:ring-sidebar-border">
        <header className="flex h-14 shrink-0 items-center gap-2 px-3">
          <SidebarTrigger size="icon" aria-label="Toggle sidebar" />
          <div className="min-w-0 flex-1">{title}</div>
          <NotificationsBell />
          {actions}
          {details && (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Toggle details"
              onClick={toggle}
            >
              <PanelRightIcon />
            </Button>
          )}
        </header>
        {children}
      </main>
      {details && dockOpen && (
        <aside
          aria-label="Details"
          className="hidden w-80 shrink-0 overflow-y-auto rounded-3xl bg-sidebar p-4 ring-1 ring-sidebar-border [scrollbar-width:thin] lg:block"
        >
          {details}
        </aside>
      )}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="overflow-y-auto bg-sidebar p-4">
          <SheetTitle className="sr-only">Details</SheetTitle>
          <SheetDescription className="sr-only">
            The project and the state of this task
          </SheetDescription>
          {details}
        </SheetContent>
      </Sheet>
    </div>
  );
}
