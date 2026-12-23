import { MessageSquareShareIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { usePostReview } from "../client";

export function PostReviewButton({
  taskId,
  isDisabled,
}: {
  taskId: string;
  isDisabled: boolean;
}) {
  const post = usePostReview(taskId);
  const send = () =>
    post.mutate(undefined, {
      onSuccess: ({ url }) =>
        toast.success("The review is on GitHub", {
          action: {
            label: "Open",
            onClick: () => window.open(url, "_blank", "noreferrer"),
          },
        }),
      onError: ({ message }) =>
        toast.error("The review is not on GitHub", { description: message }),
    });
  return (
    <Button
      variant="outline"
      disabled={isDisabled || post.isPending || post.isSuccess}
      onClick={send}
    >
      <MessageSquareShareIcon />
      {post.isPending ? "Posting…" : post.isSuccess ? "Posted" : "Post review"}
    </Button>
  );
}
