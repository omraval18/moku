import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  useReviewPull as useMakeReview,
  useSendMessage,
} from "@/modules/conversation/client";
import type { Pull } from "@/modules/github/contract";
import { taskPath } from "@/modules/tasks/client";
import { useWorkspace } from "./workspace-context";

/** Lets the crew look at a pull request in a conversation of its own. */
export function useReviewPull(projectId: string) {
  const router = useRouter();
  const make = useMakeReview(projectId);
  const send = useSendMessage();
  const { setSheetOpen } = useWorkspace().details;
  return ({ number, title }: Pull) => {
    if (make.isPending) return;
    const work = make.mutateAsync(number).then((task) => {
      send(
        task.id,
        `Review pull request #${number}, "${title}". Start a thread for every agent in the crew that reviews, tests or checks security, each for their own subject. Do not review it yourself. Change nothing yet.`,
      );
      setSheetOpen(false);
      router.push(taskPath(task.id));
    });
    toast.promise(work, {
      loading: `Getting the code of #${number}`,
      success: `The crew looks at #${number}`,
      error: (error: Error) => error.message,
    });
  };
}
