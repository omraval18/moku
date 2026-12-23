import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useSendMessage } from "@/modules/conversation/client";
import { taskPath, titleFrom, useCreateTask } from "@/modules/tasks/client";
import { useWorkspace } from "./workspace-context";

/** Makes a conversation, sends its first message and opens it. */
export function useStartConversation() {
  const router = useRouter();
  const createTask = useCreateTask();
  const send = useSendMessage();
  const { setSheetOpen } = useWorkspace().details;

  const start = (projectId: string, text: string, onStart?: () => void) =>
    createTask.mutate(
      { projectId, title: titleFrom(text) },
      {
        onSuccess: (task) => {
          send(task.id, text);
          onStart?.();
          setSheetOpen(false);
          router.push(taskPath(task.id));
        },
        onError: (error) =>
          toast.error("Couldn't start the conversation", {
            description: error.message,
          }),
      },
    );
  return { start, isStarting: createTask.isPending };
}
