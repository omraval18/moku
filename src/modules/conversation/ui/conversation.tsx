"use client";

import { type ReactNode, useState } from "react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { ChangesBar } from "@/modules/code/ui";
import { Notice } from "@/shared/ui/notice";
import { useConversation, useSendMessage } from "../client";
import { Composer } from "./composer";
import { MessageList } from "./message-list";
import { QueuedMessages } from "./queued-messages";
import { ReplyError } from "./reply-error";

type Props = {
  taskId: string;
  isLive: boolean;
  project: { id: string; name: string };
  /** Shown until the first message. */
  empty: ReactNode;
};

export function Conversation({ taskId, isLive, project, empty }: Props) {
  const [draft, setDraft] = useState("");
  const send = useSendMessage();
  const { messages, error, loadError, ...chat } = useConversation(
    taskId,
    isLive,
  );

  const body = () => {
    if (loadError) {
      return (
        <Notice
          title="Can't load this conversation"
          description={loadError.message}
          action={{ label: "Try again", onClick: () => chat.reload() }}
        />
      );
    }
    if (chat.isLoading) return <ConversationSkeleton />;
    if (messages.length === 0) return empty;
    return (
      <MessageList
        taskId={taskId}
        messages={messages}
        isWaiting={chat.isWaiting}
        isBusy={chat.isBusy}
      >
        {(error || chat.isUnanswered) && (
          <ReplyError
            error={
              error ??
              new Error(
                chat.isBroken
                  ? "Moku restarted while the crew was at work. What they changed is kept."
                  : "Your message has no reply yet.",
              )
            }
            onRetry={chat.retry}
          />
        )}
      </MessageList>
    );
  };

  const couldNotStop = () => {
    toast.error("Couldn't stop the reply", {
      description: "It may still be running. Try again.",
    });
  };

  return (
    <>
      {body()}
      <div className="mx-auto w-full max-w-188 p-2 pt-0">
        <ChangesBar taskId={taskId} isBusy={chat.isBusy} />
        <QueuedMessages
          messages={chat.queued}
          isPaused={!chat.isBusy}
          onSend={(id) => chat.sendNow(id).catch(couldNotStop)}
          onRemove={chat.unqueue}
        />
        <Composer
          projectId={project.id}
          placeholder={`Message the crew about ${project.name}`}
          value={draft}
          onChange={setDraft}
          onStop={
            chat.isBusy ? () => chat.stop().catch(couldNotStop) : undefined
          }
          onSubmit={(text) => {
            setDraft("");
            send(taskId, text);
          }}
        />
      </div>
    </>
  );
}

function ConversationSkeleton() {
  return (
    <output
      aria-label="Loading conversation"
      className="mx-auto flex w-full max-w-188 flex-1 flex-col gap-3 p-4"
    >
      <Skeleton className="mb-3 h-9 w-2/5 self-end rounded-2xl" />
      <Skeleton className="h-4 w-11/12" />
      <Skeleton className="h-4 w-4/5" />
      <Skeleton className="h-4 w-3/5" />
    </output>
  );
}
