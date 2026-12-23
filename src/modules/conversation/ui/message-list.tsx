"use client";

import { ArrowDownIcon } from "lucide-react";
import { type ReactNode, useEffect, useEffectEvent } from "react";
import { Button } from "@/components/ui/button";
import type { MokuMessage } from "../contract";
import { Message } from "./message";
import { useStickToBottom } from "./use-stick-to-bottom";
import { WorkingLine } from "./working-line";

export function MessageList({
  taskId,
  chatId,
  messages,
  isWaiting,
  isBusy,
  children,
}: {
  taskId: string;
  /** The task's conversation or a thread's. */
  chatId: string;
  messages: MokuMessage[];
  isWaiting: boolean;
  isBusy: boolean;
  /** Follows the last message, e.g. an error. */
  children?: ReactNode;
}) {
  const { scrollerRef, contentRef, onScroll, isStuck, scrollToEnd } =
    useStickToBottom();
  const last = messages.at(-1);
  const isWriting =
    last?.role === "assistant" && last.parts.at(-1)?.type === "text";
  const onSent = useEffectEvent(scrollToEnd);

  useEffect(() => {
    if (isWaiting) onSent();
  }, [isWaiting]);

  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={scrollerRef}
        onScroll={onScroll}
        className="h-full overflow-y-auto overscroll-contain px-4 [scrollbar-width:thin]"
      >
        <div
          ref={contentRef}
          role="log"
          aria-label="Conversation"
          aria-busy={isBusy}
          className="mx-auto flex max-w-180 flex-col gap-5 pt-4 pb-6"
        >
          {messages.map((message, index) => (
            <Message
              key={message.id}
              taskId={taskId}
              message={message}
              isStreaming={isBusy && index === messages.length - 1}
            />
          ))}
          {(isWaiting || (isBusy && !isWriting)) && (
            <WorkingLine chatId={chatId} />
          )}
          {children}
        </div>
      </div>
      {!isStuck && (
        <Button
          variant="outline"
          size="icon"
          aria-label="Jump to latest"
          className="absolute inset-x-0 bottom-2 mx-auto rounded-full bg-popover! shadow-lg"
          onClick={scrollToEnd}
        >
          <ArrowDownIcon />
        </Button>
      )}
    </div>
  );
}
