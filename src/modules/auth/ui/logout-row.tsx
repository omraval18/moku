"use client";

import { LogOutIcon } from "lucide-react";
import { SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { useAuth, useLogout } from "../client";

export function LogoutRow() {
  const user = useAuth().data?.user;
  const logout = useLogout();
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
      >
        <LogOutIcon className="rtl:-scale-x-100" />
        <span className="shrink-0">Log out</span>
        <span className="ms-auto truncate text-text-secondary">
          {user?.name}
        </span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
