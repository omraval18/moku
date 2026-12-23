import { Skeleton } from "@/components/ui/skeleton";

export function TaskListSkeleton() {
  return (
    <output aria-label="Loading tasks" className="block">
      {[70, 85, 60, 75, 50].map((width) => (
        <div key={width} className="flex h-14 items-center gap-2.5 px-2">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-2.5 w-1/3" />
            <Skeleton className="h-3" style={{ width: `${width}%` }} />
          </div>
        </div>
      ))}
    </output>
  );
}
