"use client";

import {
  BotIcon,
  FolderPlusIcon,
  PlugIcon,
  PlusIcon,
  SearchIcon,
  SettingsIcon,
  ZapIcon,
} from "lucide-react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Kbd } from "@/components/ui/kbd";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { LogoutRow } from "@/modules/auth/ui";
import { usePrefetchConversation } from "@/modules/conversation/client";
import { TaskInbox } from "@/modules/tasks/ui";
import { Art } from "@/shared/ui/art";
import { cx } from "@/utils/cx";
import { ThemeButton } from "./theme-button";
import { useWorkspace } from "./workspace-context";

export function AppSidebar() {
  const [search, setSearch] = useState("");
  const pathname = usePathname();
  const { taskId } = useParams<{ taskId?: string }>();
  const { setOpenMobile } = useSidebar();
  const { setDialog } = useWorkspace();
  const prefetch = usePrefetchConversation();
  const closeDrawer = () => setOpenMobile(false);

  return (
    <Sidebar
      variant="floating"
      className="*:data-[slot=sidebar-inner]:rounded-3xl! *:data-[slot=sidebar-inner]:overflow-hidden"
    >
      <SidebarHeader className="gap-3 p-3">
        <div className="flex items-center gap-2.5">
          <Art src="/brand/logo-head.svg" className="size-8 rounded-xl" />
          <span className="flex-1 text-headline-semibold">Moku</span>
          <ThemeButton />
        </div>
        <div className="flex gap-2">
          <InputGroup className="rounded-full">
            <InputGroupInput
              type="search"
              aria-label="Search tasks and projects"
              placeholder="Search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
          </InputGroup>
          <Link
            href="/"
            aria-label="New conversation"
            onClick={closeDrawer}
            className={cx(buttonVariants(), "w-14 rounded-full")}
          >
            <PlusIcon />
          </Link>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-1.5">
        <TaskInbox
          search={search}
          activeId={taskId}
          onIntent={prefetch}
          onSelect={closeDrawer}
        />
      </SidebarContent>
      <SidebarFooter className="border-separator-border border-t">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={() => setDialog("commands")}>
              <ZapIcon />
              Jump to
              <Kbd className="ms-auto">⌘K</Kbd>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              render={<Link href="/agents" onClick={closeDrawer} />}
              isActive={pathname === "/agents"}
            >
              <BotIcon />
              Agents
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={() => setDialog("add-project")}>
              <FolderPlusIcon />
              Add project
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={() => setDialog("plans")}>
              <PlugIcon />
              Plans
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              render={<Link href="/settings" onClick={closeDrawer} />}
              isActive={pathname === "/settings"}
            >
              <SettingsIcon />
              Settings
            </SidebarMenuButton>
          </SidebarMenuItem>
          <LogoutRow />
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
