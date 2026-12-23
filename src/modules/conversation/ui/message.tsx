"use client";

import { code } from "@streamdown/code";
import { memo } from "react";
import { Streamdown } from "streamdown";
import type { MokuMessage } from "../contract";

const plugins = { code };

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
  if (!text) return null;

  if (message.role === "user") {
    return (
      <div className="wrap-anywhere max-w-[85%] self-end whitespace-pre-wrap rounded-2xl bg-background-tertiary-default px-3.5 py-2 text-body-regular text-text-primary">
        <span className="sr-only">You: </span>
        {text}
      </div>
    );
  }
  return (
    <div className="wrap-anywhere min-w-0 text-body-regular text-text-primary">
      <span className="sr-only">Moku: </span>
      <Streamdown
        animated
        caret="block"
        isAnimating={isStreaming}
        linkSafety={{ enabled: false }}
        plugins={plugins}
      >
        {text}
      </Streamdown>
    </div>
  );
});
