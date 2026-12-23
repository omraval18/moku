"use client";

import { BellIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useUnread } from "../client";
import { NotificationPanel } from "./notification-panel";

export function NotificationsBell() {
  const [isOpen, setIsOpen] = useState(false);
  const unread = useUnread();
  const count = unread.total > 99 ? "99+" : unread.total;

  const onOpenChange = (willOpen: boolean) => {
    // The panel lists what the toasts say.
    if (willOpen) toast.dismiss();
    setIsOpen(willOpen);
  };

  return (
    <Popover open={isOpen} onOpenChange={onOpenChange}>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="relative"
            aria-label={
              unread.total ? `Notifications, ${count} unread` : "Notifications"
            }
          />
        }
      >
        <motion.span
          // News rings the bell once.
          key={unread.total}
          initial={unread.total ? { rotate: 0 } : false}
          animate={
            unread.total ? { rotate: [0, 14, -11, 7, -3, 0] } : undefined
          }
          transition={{ duration: 0.5 }}
          className="origin-top"
        >
          <BellIcon />
        </motion.span>
        <AnimatePresence>
          {unread.total > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ type: "spring", stiffness: 600, damping: 28 }}
              className="absolute -end-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent-500 px-1 text-accent-foreground text-caption-2-semibold tabular-nums"
            >
              {count}
            </motion.span>
          )}
        </AnimatePresence>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        data-notifications-panel
        aria-label="Notifications"
        className="flex h-[min(36rem,var(--available-height))] w-[min(26rem,calc(100vw-1rem))] flex-col gap-0 overflow-hidden rounded-3xl p-0"
      >
        <NotificationPanel unread={unread} onClose={() => setIsOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}
