"use client";

import { memo } from "react";
import { AgentAvatar } from "@/modules/agents/ui";
import type { MokuMessage } from "../contract";
import { Markdown } from "./markdown";
import { ReportCard } from "./report-card";

const textOf = ({ parts }: MokuMessage) =>
  parts.flatMap((part) => (part.type === "text" ? part.text : [])).join("\n\n");

export const Message = memo(function Message({
  message,
  isStreaming,
}: {
  message: MokuMessage;
  isStreaming: boolean;
}) {
  const text = textOf(message);

  if (message.role === "user") {
    return (
      <div className="wrap-anywhere max-w-[85%] self-end whitespace-pre-wrap rounded-2xl bg-background-tertiary-default px-3.5 py-2 text-body-regular text-text-primary">
        <span className="sr-only">You: </span>
        {text}
      </div>
    );
  }

  const agent = message.metadata?.agent;
  const reports = message.parts.filter((part) => part.type === "data-report");
  if (!text && !reports.length) return null;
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
      {reports.map((part) => (
        <ReportCard key={part.id} report={part.data} isLive={isStreaming} />
      ))}
      {text && <Markdown isStreaming={isStreaming}>{text}</Markdown>}
    </div>
  );
});
