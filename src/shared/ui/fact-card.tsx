import type { ReactNode } from "react";
import { cx } from "@/utils/cx";

export function FactCard({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-separator-border bg-background-tertiary-default/40 px-3">
      {title && (
        <h3 className="pt-3 text-caption-1-medium text-text-secondary">
          {title}
        </h3>
      )}
      {children}
    </section>
  );
}

export function FactRow({
  label,
  mono = false,
  children,
}: {
  label: string;
  mono?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-4 border-separator-border border-b py-2 text-body-2-medium last:border-b-0">
      <span className="shrink-0 text-text-secondary">{label}</span>
      <span
        className={cx(
          "min-w-0 text-end text-text-primary wrap-anywhere",
          mono && "font-mono",
        )}
      >
        {children}
      </span>
    </div>
  );
}
