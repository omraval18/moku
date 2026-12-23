import { ArrowUpIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MokuMessage } from "../contract";

type Props = {
  messages: MokuMessage[];
  /** Nothing is running, so they wait for the user. */
  isPaused: boolean;
  onSend: (id: string) => void;
  onRemove: (id: string) => void;
};

const textOf = ({ parts }: MokuMessage) =>
  parts.map((part) => (part.type === "text" ? part.text : "")).join(" ");

/** Messages written while the crew was busy, in the order they go out. */
export function QueuedMessages({
  messages,
  isPaused,
  onSend,
  onRemove,
}: Props) {
  if (!messages.length) return null;
  return (
    <section
      aria-label="Waiting messages"
      className="mx-3 mb-2 rounded-2xl border border-separator-border bg-background-secondary-default py-1.5 ps-4 pe-1.5"
    >
      <h2 className="text-caption-1-medium text-text-secondary">
        {isPaused ? "Paused. Send one to go on." : "Up next"}
      </h2>
      <ul className="max-h-36 overflow-y-auto">
        {messages.map((message) => (
          <li key={message.id} className="flex items-center gap-1">
            <p className="min-w-0 flex-1 truncate text-body-regular text-text-primary">
              {textOf(message)}
            </p>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Send now"
              title={isPaused ? "Send now" : "Stop the reply and send now"}
              className="rounded-full"
              onClick={() => onSend(message.id)}
            >
              <ArrowUpIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Remove"
              title="Remove"
              className="rounded-full"
              onClick={() => onRemove(message.id)}
            >
              <XIcon />
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
