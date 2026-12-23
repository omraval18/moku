"use client";

import { memo } from "react";
import { AgentAvatar } from "@/modules/agents/ui";
import type { MokuMessage } from "../contract";
import { blocksOf } from "./blocks";
import { durationOf } from "./duration";
import { Markdown } from "./markdown";
import { ReportCard } from "./report-card";
import { StepList } from "./step-list";
import { ThreadCard } from "./thread-card";

const textOf = ({ parts }: MokuMessage) =>
  parts.flatMap((part) => (part.type === "text" ? part.text : [])).join("\n\n");

/** Only worth a line when agents worked on something. */
function tookOf({ parts, metadata }: MokuMessage) {
  if (!metadata?.endedAt || !parts.some((p) => p.type === "data-step")) {
    return null;
  }
  return (
    <p className="text-caption-1-medium text-text-secondary">
      Worked for {durationOf(metadata.createdAt, metadata.endedAt)}
    </p>
  );
}

/** The user's words, or what an agent asked for in a thread. */
function Question({ message }: { message: MokuMessage }) {
  const asker = message.metadata?.agent;
  return (
    <div className="flex max-w-[85%] flex-col items-end gap-1 self-end">
      {asker && (
        <p className="flex items-center gap-1.5 text-caption-1-medium text-text-secondary">
          <AgentAvatar avatar={asker.avatar} className="size-4" />
          {asker.name} asked
        </p>
      )}
      <div className="wrap-anywhere max-w-full whitespace-pre-wrap rounded-2xl bg-background-tertiary-default px-3.5 py-2 text-body-regular text-text-primary">
        {!asker && <span className="sr-only">You: </span>}
        {textOf(message)}
      </div>
    </div>
  );
}

export const Message = memo(function Message({
  taskId,
  message,
  isStreaming,
}: {
  taskId: string;
  message: MokuMessage;
  isStreaming: boolean;
}) {
  if (message.role === "user") return <Question message={message} />;

  const agent = message.metadata?.agent;
  const blocks = blocksOf(message);
  if (!blocks.length) return null;
  return (
    <div className="wrap-anywhere flex min-w-0 flex-col gap-2.5 text-body-regular text-text-primary">
      {agent ? (
        <p className="flex items-center gap-2 text-body-medium">
          <AgentAvatar avatar={agent.avatar} className="size-6" />
          {agent.name}
        </p>
      ) : (
        <span className="sr-only">Moku: </span>
      )}
      {blocks.map((block, index) => {
        const isLast = isStreaming && index === blocks.length - 1;
        switch (block.type) {
          case "text":
            return (
              <Markdown key={block.key} isStreaming={isLast}>
                {block.text}
              </Markdown>
            );
          case "steps":
            return (
              <StepList key={block.key} items={block.items} isLive={isLast} />
            );
          case "thread":
            return (
              <ThreadCard
                key={`thread-${block.key}`}
                taskId={taskId}
                handed={block.thread}
              />
            );
          case "report":
            return (
              <ReportCard
                key={`report-${block.key}`}
                report={block.report}
                items={block.items}
                isLive={isStreaming}
              />
            );
          default:
            return null;
        }
      })}
      {tookOf(message)}
    </div>
  );
});
