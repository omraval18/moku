import { Suspense } from "react";
import { Workspace } from "@/modules/workspace/ui";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense>
      <Workspace>{children}</Workspace>
    </Suspense>
  );
}
