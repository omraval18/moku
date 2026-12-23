"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCreateIssue } from "../client";
import { createIssueSchema } from "../contract";

type Props = {
  projectId: string;
  repo: string;
  isOpen: boolean;
  onClose: () => void;
};

export function IssueDialog({ projectId, repo, isOpen, onClose }: Props) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New issue</DialogTitle>
          <DialogDescription>
            Everyone who can see {repo} will see it.
          </DialogDescription>
        </DialogHeader>
        <IssueForm projectId={projectId} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
}

function IssueForm({
  projectId,
  onClose,
}: Pick<Props, "projectId" | "onClose">) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [isFirst, setIsFirst] = useState(false);
  const create = useCreateIssue(projectId);
  const input = createIssueSchema.safeParse({ title, body, isFirst });

  const submit = () => {
    if (!input.success || create.isPending) return;
    create.mutate(input.data, {
      onSuccess: ({ number, url }) => {
        onClose();
        toast.success(`Issue #${number} is on GitHub`, {
          action: {
            label: "Open",
            onClick: () => window.open(url, "_blank", "noreferrer"),
          },
        });
      },
    });
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="contents"
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="issue-title">Title</FieldLabel>
          <Input
            id="issue-title"
            autoComplete="off"
            maxLength={200}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="issue-body">Description</FieldLabel>
          <Textarea
            id="issue-body"
            rows={5}
            className="max-h-60"
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
        </Field>
        {/* biome-ignore lint/a11y/noLabelWithoutControl: the checkbox is inside */}
        <label className="flex cursor-pointer items-start gap-3 text-body-regular text-text-primary">
          <Checkbox
            checked={isFirst}
            onCheckedChange={setIsFirst}
            className="mt-0.5"
          />
          Start the next night with the files this issue names
        </label>
        {create.error && <FieldError>{create.error.message}</FieldError>}
      </FieldGroup>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={!input.success || create.isPending}>
          {create.isPending ? "Creating…" : "Create issue"}
        </Button>
      </DialogFooter>
    </form>
  );
}
