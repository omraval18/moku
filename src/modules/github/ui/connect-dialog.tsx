"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useConnectGitHub } from "../client";
import { connectSchema } from "../contract";

const steps = [
  "GitHub opens and asks you to create your own Moku app. Keep its name or change it.",
  "Choose the repos Moku may open. You can change them at any time.",
  "You come back here, connected.",
];

export function ConnectDialog({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Connect GitHub</DialogTitle>
          <DialogDescription>
            There is no token to copy. The app's key stays on your Moku server.
          </DialogDescription>
        </DialogHeader>
        <ConnectForm />
      </DialogContent>
    </Dialog>
  );
}

function ConnectForm() {
  const [organization, setOrganization] = useState("");
  const connect = useConnectGitHub();
  const name = organization.trim() || undefined;
  const check = connectSchema.safeParse({ organization: name });
  const error = check.error?.issues[0].message ?? connect.error?.message;
  // Stays busy until GitHub's page has loaded.
  const isBusy = connect.isPending || connect.isSuccess;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (check.success && !isBusy) connect.mutate(name);
      }}
      className="contents"
    >
      <ol className="flex flex-col gap-3">
        {steps.map((step, index) => (
          <li
            key={step}
            className="flex gap-3 text-body-regular text-text-primary"
          >
            <span
              aria-hidden
              className="flex size-6 shrink-0 items-center justify-center rounded-full bg-background-tertiary-default text-caption-1-semibold"
            >
              {index + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>
      <Field data-invalid={Boolean(error)}>
        <FieldLabel htmlFor="github-organization">
          Organization (optional)
        </FieldLabel>
        <Input
          id="github-organization"
          placeholder="acme"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={Boolean(error)}
          aria-describedby="github-organization-note"
          value={organization}
          onChange={(event) => setOrganization(event.target.value)}
        />
        {error ? (
          <FieldError id="github-organization-note">{error}</FieldError>
        ) : (
          <FieldDescription id="github-organization-note">
            Fill this in when the repos belong to an organization, not to you.
          </FieldDescription>
        )}
      </Field>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" aria-disabled={isBusy}>
          {isBusy ? "Opening GitHub…" : "Continue on GitHub"}
        </Button>
      </DialogFooter>
    </form>
  );
}
