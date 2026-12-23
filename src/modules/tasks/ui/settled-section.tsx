"use client";

import { ChevronDownIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

export function SettledSection({
  count,
  children,
}: {
  count: number;
  children: ReactNode;
}) {
  return (
    <Collapsible defaultOpen>
      <CollapsibleTrigger className="group flex h-8 w-full cursor-pointer items-center gap-1 rounded-lg px-2 text-caption-1-medium text-text-secondary outline-none transition-colors duration-150 hover:text-text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
        <span className="flex-1 text-start">Settled</span>
        <span className="tabular-nums">{count}</span>
        <ChevronDownIcon
          aria-hidden
          className="size-4 transition-transform duration-150 group-aria-[expanded=false]:-rotate-90"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>{children}</CollapsibleContent>
    </Collapsible>
  );
}
