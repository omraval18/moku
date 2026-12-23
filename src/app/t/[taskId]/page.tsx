import { Suspense } from "react";
import { ScreenSkeleton, TaskScreen } from "@/modules/workspace/ui";

export default function TaskPage() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <TaskScreen />
    </Suspense>
  );
}
