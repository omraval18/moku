"use client";

import { memo } from "react";
import { AgentAvatar } from "@/modules/agents/ui";
import type { MokuMessage } from "../contract";
import { blocksOf } from "./blocks";
import { Markdown } from "./markdown";
import { ReportCard } from "./report-card";
import { StepList } from "./step-list";

const textOf = ({ parts }: MokuMessage) =>
  parts.flatMap((part) => (part.type === "text" ? part.text : [])).join("\n\n");

/** Only worth a line when agents worked on something. */
function tookOf({ parts, metadata }: MokuMessage) {
  if (!metadata?.endedAt || !parts.some((p) => p.type === "data-step")) {
    return null;
  }
  const { createdAt, endedAt } = metadata;
  const seconds = Math.round(
    (Date.parse(endedAt) - Date.parse(createdAt)) / 1000,
  );
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const words = [
    hours && `${hours}h`,
    minutes && `${minutes}m`,
    !hours && `${seconds % 60}s`,
  ];
  return (
    <p className="text-caption-1-medium text-text-tertiary">
      Worked for {words.filter(Boolean).join(" ")}
    </p>
  );
}

export const Message = memo(function Message({
  message,
  isStreaming,
}: {
  message: MokuMessage;
  isStreaming: boolean;
}) {
  if (message.role === "user") {
    return (
      <div className="wrap-anywhere max-w-[85%] self-end whitespace-pre-wrap rounded-2xl bg-background-tertiary-default px-3.5 py-2 text-body-regular text-text-primary">
        <span className="sr-only">You: </span>
        {textOf(message)}
      </div>
    );
  }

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
