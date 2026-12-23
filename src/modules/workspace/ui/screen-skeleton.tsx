import { Skeleton } from "@/components/ui/skeleton";

/** Holds the panel's place while the workspace loads its first data. */
export function ScreenSkeleton() {
  return (
    <main
      aria-busy="true"
      className="flex flex-1 flex-col justify-between bg-sidebar p-3 md:rounded-3xl md:ring-1 md:ring-sidebar-border"
    >
      <Skeleton className="h-8 w-48 rounded-full" />
      <Skeleton className="mx-auto h-24 w-full max-w-184 rounded-3xl" />
    </main>
  );
}
