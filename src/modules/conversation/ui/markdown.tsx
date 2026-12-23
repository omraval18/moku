"use client";

import { code } from "@streamdown/code";
import { type Components, Streamdown } from "streamdown";

const plugins = { code };

// An image loads by itself, so text hidden in a repo could use its address to
// send the code out. A link waits for a click.
const components: Components = {
  img: ({ src, alt }) => (
    <a
      className="font-medium text-primary underline"
      href={String(src)}
      rel="noreferrer"
      target="_blank"
    >
      {alt || "Image"}
    </a>
  ),
};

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
      components={components}
      isAnimating={isStreaming}
      linkSafety={{ enabled: false }}
      plugins={plugins}
    >
      {children}
    </Streamdown>
  );
}
