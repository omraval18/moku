import { CheckCheckIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PopoverTitle } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useReadNotifications } from "../client";
import type { NotificationFilter, Unread } from "../contract";
import { DesktopAlertsRow } from "./desktop-alerts-row";
import { NotificationList } from "./notification-list";

const tabs: {
  filter: NotificationFilter;
  name: string;
  count: keyof Unread;
}[] = [
  { filter: "all", name: "All", count: "total" },
  { filter: "urgent", name: "Needs you", count: "urgent" },
];

export function NotificationPanel({
  unread,
  onClose,
}: {
  unread: Unread;
  onClose: () => void;
}) {
  const read = useReadNotifications();
  return (
    <>
      <div className="flex h-12 shrink-0 items-center justify-between ps-4 pe-2">
        <PopoverTitle className="text-headline-semibold">
          Notifications
        </PopoverTitle>
        <Button
          variant="ghost"
          size="sm"
          disabled={!unread.total}
          onClick={() => read({ until: new Date().toISOString() })}
        >
          <CheckCheckIcon />
          Mark all read
        </Button>
      </div>
      <Tabs defaultValue="all" className="min-h-0 flex-1 gap-1">
        <TabsList className="mx-3 w-auto">
          {tabs.map(({ filter, name, count }) => (
            <TabsTrigger key={filter} value={filter}>
              {name}
              {unread[count] > 0 && (
                <span className="text-text-secondary tabular-nums">
                  {unread[count]}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map(({ filter }) => (
          <TabsContent
            key={filter}
            value={filter}
            className="flex min-h-0 flex-col data-hidden:hidden"
          >
            <NotificationList filter={filter} onOpen={onClose} />
          </TabsContent>
        ))}
      </Tabs>
      <DesktopAlertsRow />
    </>
  );
}
