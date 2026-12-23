"use client";

import { ArrowUpIcon, SquareIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { useMediaQuery } from "@/shared/ui/use-media-query";
import { ModelSelect } from "./model-select";

type Props = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (text: string) => void;
  /** Present while a reply is on its way. */
  onStop?: () => void;
  isDisabled?: boolean;
  placeholder: string;
  /** Sits at the start of the bottom row. */
  children?: ReactNode;
};

export function Composer({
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
  const text = value.trim();
  const canSend = text !== "" && !isDisabled && !onStop;
  const submit = () => {
    if (canSend) onSubmit(text);
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {/* The group dims itself while Send is disabled and rings on focus; neither suits a composer. */}
      <InputGroup className="rounded-3xl border-separator-border bg-background-primary-default! opacity-100! ring-0! focus-within:border-border-button-default!">
        <InputGroupTextarea
          aria-label="Message"
          placeholder={placeholder}
          autoFocus={hasKeyboard}
          maxLength={16_000}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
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
          {onStop ? (
            <Button
              key="stop"
              variant="outline"
              size="icon-lg"
              aria-label="Stop"
              className="ms-auto rounded-full"
              onClick={onStop}
            >
              <SquareIcon className="size-3 fill-current" />
            </Button>
          ) : (
            <Button
              key="send"
              type="submit"
              size="icon-lg"
              aria-label="Send"
              className="ms-auto rounded-full"
              disabled={!canSend}
            >
              <ArrowUpIcon className="size-5" />
            </Button>
          )}
        </InputGroupAddon>
      </InputGroup>
    </form>
  );
}
