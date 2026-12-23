"use client";

import { ArrowUpIcon, SquareIcon } from "lucide-react";
import { type ReactNode, useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { useCrew } from "@/modules/agents/client";
import { useMediaQuery } from "@/shared/ui/use-media-query";
import { MentionList } from "./mention-list";
import { ModelSelect } from "./model-select";
import { useMentions } from "./use-mentions";

type Props = {
  /** Its crew is what `@` suggests. */
  projectId: string;
  /** Off in a thread, which talks to its one agent. */
  canMention?: boolean;
  value: string;
  onChange: (value: string) => void;
  onSubmit: (text: string) => void;
  /** Present while a reply is on its way. A message sent then waits its turn. */
  onStop?: () => void;
  isDisabled?: boolean;
  placeholder: string;
  /** Sits at the start of the bottom row. */
  children?: ReactNode;
};

export function Composer({
  projectId,
  canMention = true,
  value,
  onChange,
  onSubmit,
  onStop,
  isDisabled = false,
  placeholder,
  children,
}: Props) {
  // Focusing on a touch screen would raise the keyboard over the conversation.
  const hasKeyboard = useMediaQuery("(pointer: fine)");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const listId = useId();
  const { members } = useCrew(projectId);
  const mentions = useMentions({
    agents: canMention ? members : [],
    value,
    onChange,
    inputRef,
  });
  const isSuggesting = mentions.matches.length > 0;
  const text = value.trim();
  const canSend = text !== "" && !isDisabled;
  const submit = () => {
    if (canSend) onSubmit(text);
  };

  return (
    <form
      className="relative"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {isSuggesting && (
        <MentionList
          id={listId}
          agents={mentions.matches}
          active={mentions.active}
          onPick={mentions.pick}
        />
      )}
      {/* The group dims itself while Send is disabled and rings on focus; neither suits a composer. */}
      <InputGroup className="rounded-3xl border-separator-border bg-background-primary-default! opacity-100! ring-0! focus-within:border-border-button-default!">
        <InputGroupTextarea
          ref={inputRef}
          aria-label="Message"
          aria-autocomplete="list"
          aria-controls={isSuggesting ? listId : undefined}
          aria-activedescendant={
            isSuggesting ? `${listId}-${mentions.active}` : undefined
          }
          onSelect={(event) =>
            mentions.onCaret(event.currentTarget.selectionStart)
          }
          placeholder={placeholder}
          autoFocus={hasKeyboard}
          maxLength={16_000}
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
            mentions.onCaret(event.target.selectionStart);
          }}
          onKeyDown={(event) => {
            if (mentions.onKeyDown(event)) return;
            if (event.key !== "Enter" || event.shiftKey) return;
            if (event.nativeEvent.isComposing) return;
            event.preventDefault();
            submit();
          }}
          className="max-h-48 min-h-11 px-4 pt-3"
        />
        <InputGroupAddon align="block-end">
          {children}
          <ModelSelect />
          <div className="ms-auto flex gap-1.5">
            {onStop && (
              <Button
                variant="outline"
                size="icon-lg"
                aria-label="Stop"
                className="rounded-full"
                onClick={onStop}
              >
                <SquareIcon className="size-3 fill-current" />
              </Button>
            )}
            {(!onStop || canSend) && (
              <Button
                type="submit"
                size="icon-lg"
                aria-label={onStop ? "Send after this reply" : "Send"}
                className="rounded-full"
                disabled={!canSend}
              >
                <ArrowUpIcon className="size-5" />
              </Button>
            )}
          </div>
        </InputGroupAddon>
      </InputGroup>
    </form>
  );
}
