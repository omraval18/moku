"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useRemoveSkill, useSaveSkill } from "../client";
import {
  type Skill,
  type SkillInput,
  skillInputSchema,
  skillLimits,
} from "../contract";
import { libraryUrl } from "../library";

/** `skill` is the one to edit, "new" starts a blank one, `null` is closed. */
export function SkillEditor({
  skill,
  onClose,
}: {
  skill: Skill | "new" | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={skill !== null} onOpenChange={onClose}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {skill === "new" ? "New skill" : "Edit skill"}
          </DialogTitle>
          <DialogDescription>
            Only agents you give this skill to can use it.
          </DialogDescription>
        </DialogHeader>
        {skill && (
          <SkillForm
            skill={skill === "new" ? undefined : skill}
            onDone={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function SkillForm({ skill, onDone }: { skill?: Skill; onDone: () => void }) {
  const [input, setInput] = useState<SkillInput>(
    skill ?? { name: "", description: "", content: "" },
  );
  const save = useSaveSkill();
  const remove = useRemoveSkill();
  const valid = skillInputSchema.safeParse(input);
  const set = (change: Partial<SkillInput>) =>
    setInput((current) => ({ ...current, ...change }));
  const error = save.error ?? remove.error;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!valid.success) return;
        save.mutate(
          { id: skill?.id, input: valid.data },
          { onSuccess: onDone },
        );
      }}
      className="flex flex-col gap-5"
    >
      {skill?.source && (
        <p className="text-body-2-regular text-text-secondary">
          Your copy of{" "}
          <a
            href={`${libraryUrl}/${skill.source.id}`}
            target="_blank"
            rel="noreferrer"
            className="underline wrap-anywhere"
          >
            {skill.source.id}
          </a>
          {skill.source.files > 0 &&
            `, with ${skill.source.files} linked file${skill.source.files === 1 ? "" : "s"}`}
          .
        </p>
      )}
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="skill-name">Name</FieldLabel>
          <Input
            id="skill-name"
            placeholder="Accessibility review"
            autoComplete="off"
            maxLength={60}
            value={input.name}
            onChange={(event) => set({ name: event.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="skill-description">Description</FieldLabel>
          <Input
            id="skill-description"
            autoComplete="off"
            maxLength={skillLimits.description}
            value={input.description}
            onChange={(event) => set({ description: event.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="skill-content">
            What the agent should know
          </FieldLabel>
          <Textarea
            id="skill-content"
            placeholder="Steps, rules and examples. Markdown works."
            maxLength={skillLimits.content}
            value={input.content}
            onChange={(event) => set({ content: event.target.value })}
            className="max-h-80 min-h-40"
          />
        </Field>
      </FieldGroup>
      {error && (
        <p role="alert" className="text-body-2-regular text-text-error-primary">
          {error.message}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={!valid.success || save.isPending}>
          {save.isPending ? "Saving…" : "Save skill"}
        </Button>
        {skill && (
          <Button
            variant="destructive"
            disabled={remove.isPending}
            onClick={() => remove.mutate(skill.id, { onSuccess: onDone })}
          >
            Delete
          </Button>
        )}
      </div>
    </form>
  );
}
