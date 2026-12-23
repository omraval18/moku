"use client";

import Link from "next/link";
import { type ReactNode, useRef } from "react";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";

type Props = {
  title: string;
  description: string;
  submit: string;
  busy: string;
  isBusy: boolean;
  error?: string;
  /** The other screen. */
  other: { text: string; label: string; href: "/login" | "/signup" };
  /** Returns whether the input was sent. */
  onSubmit: () => boolean;
  children: ReactNode;
};

export function AuthForm(props: Props) {
  const { title, description, other, isBusy, error, onSubmit } = props;
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (isBusy || onSubmit()) return;
        // After the messages are on the page.
        requestAnimationFrame(() =>
          formRef.current
            ?.querySelector<HTMLInputElement>("[aria-invalid=true]")
            ?.focus(),
        );
      }}
    >
      <header className="flex flex-col gap-1.5">
        <h1 className="text-title-1-semibold text-text-primary">{title}</h1>
        <p className="text-body-regular text-text-secondary">{description}</p>
      </header>
      <FieldGroup className="gap-4">{props.children}</FieldGroup>
      {error && (
        <p role="alert" className="text-body-regular text-text-error-primary">
          {error}
        </p>
      )}
      <Button type="submit" aria-disabled={isBusy} className="h-11 rounded-xl">
        {isBusy ? props.busy : props.submit}
      </Button>
      <p className="text-center text-body-regular text-text-secondary">
        {other.text}{" "}
        <Link
          href={other.href}
          className="rounded-sm text-body-medium text-text-primary underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {other.label}
        </Link>
      </p>
    </form>
  );
}
