"use client";

import { code } from "@streamdown/code";
import { Streamdown } from "streamdown";

const plugins = { code };

export function Markdown({
  isStreaming = false,
  children,
}: {
  isStreaming?: boolean;
  children: string;
}) {
  return (
    <Streamdown
      animated
      caret="block"
      isAnimating={isStreaming}
      linkSafety={{ enabled: false }}
      plugins={plugins}
    >
      {children}
    </Streamdown>
  );
}
