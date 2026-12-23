"use client";

import { type ReactNode, useState } from "react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { useCrew } from "@/modules/agents/client";
import { ChangesBar } from "@/modules/code/ui";
import { PullScanRow } from "@/modules/sonar/ui";
import { Notice } from "@/shared/ui/notice";
import {
  useConversation,
  useFreshChanges,
  useSendMessage,
  useStopThread,
  useThreads,
} from "../client";
import { Composer } from "./composer";
import { MessageList } from "./message-list";
import { PostReviewButton } from "./post-review-button";
import { QueuedMessages } from "./queued-messages";
import { ReplyError } from "./reply-error";
import { ThreadHeader } from "./thread-header";
import { ThreadsBar } from "./threads-bar";

type Props = {
  taskId: string;
  isLive: boolean;
  project: { id: string; name: string };
  /** A thread of the task instead of its main conversation. */
  threadId?: string;
  /** Shown until the first message. */
  empty: ReactNode;
};

export function Conversation(props: Props) {
  const { taskId, threadId, isLive, project, empty } = props;
  const [draft, setDraft] = useState("");
  const send = useSendMessage();
  const { messages, error, loadError, ...chat } = useConversation(
    { taskId, threadId },
    isLive,
  );
  const isWriting = useFreshChanges(taskId);
  const stopThread = useStopThread(taskId);
  const threads = useThreads(taskId).data?.threads ?? [];
  const thread = threads.find(({ id }) => id === threadId);
  const isAtWork = threads.some(
    ({ state }) => state === "working" || state === "queued",
  );
  const main = useCrew(project.id).members[0];
  const canStop = chat.isBusy || Boolean(threadId && chat.isRemote);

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
        chatId={threadId ?? taskId}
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

  const stop = async () => {
    await chat.stop();
    if (threadId) await stopThread(threadId);
  };
  const couldNotStop = () => {
    toast.error("Couldn't stop the reply", {
      description: "It may still be running. Try again.",
    });
  };

  return (
    <>
      {threadId && (
        <ThreadHeader
          taskId={taskId}
          threadId={threadId}
          projectId={project.id}
        />
      )}
      {body()}
      <div className="mx-auto w-full max-w-188 p-2 pt-0">
        {!threadId && <ThreadsBar taskId={taskId} />}
        <ChangesBar
          taskId={taskId}
          isBusy={isWriting}
          review={
            !threadId && (
              <PostReviewButton
                key={messages.at(-1)?.id}
                taskId={taskId}
                isDisabled={
                  isAtWork ||
                  chat.isBusy ||
                  messages.at(-1)?.role !== "assistant"
                }
              />
            )
          }
          checkOf={(pull) => (
            <PullScanRow
              taskId={taskId}
              pull={pull}
              onFix={(request) => send(taskId, request)}
            />
          )}
        />
        <QueuedMessages
          messages={chat.queued}
          isPaused={!chat.isBusy}
          onSend={(id) => chat.sendNow(id).catch(couldNotStop)}
          onRemove={chat.unqueue}
        />
        <Composer
          projectId={project.id}
          canMention={!threadId}
          placeholder={
            threadId
              ? `Message ${thread?.agent.name ?? "this agent"}`
              : `Message ${main?.name ?? "the crew"} about ${project.name}`
          }
          value={draft}
          onChange={setDraft}
          onStop={canStop ? () => stop().catch(couldNotStop) : undefined}
          onSubmit={(text) => {
            setDraft("");
            if (threadId) chat.send(text);
            else send(taskId, text);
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
