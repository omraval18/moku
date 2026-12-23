import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

/** Centred message for an empty, missing or failed view. */
export function Notice({
  title,
  description,
  media,
  action,
  children,
}: {
  title: string;
  description?: ReactNode;
  media?: ReactNode;
  action?: { label: string; onClick: () => void };
  /** More to do, below the text. */
  children?: ReactNode;
}) {
  return (
    <Empty>
      <EmptyHeader>
        {media && <EmptyMedia>{media}</EmptyMedia>}
        <EmptyTitle role="heading" aria-level={2}>
          {title}
        </EmptyTitle>
        {description && <EmptyDescription>{description}</EmptyDescription>}
      </EmptyHeader>
      {action && (
        <EmptyContent>
          <Button variant="outline" onClick={action.onClick}>
            {action.label}
          </Button>
        </EmptyContent>
      )}
      {children}
    </Empty>
  );
}
