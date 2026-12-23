"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useRemoveAgent, useSaveAgent } from "../client";
import { type Agent, type AgentInput, agentInputSchema } from "../contract";
import { AvatarCreator } from "./avatar-creator";
import { ModelField } from "./model-field";
import { RoleField } from "./role-field";
import { SkillsField } from "./skills-field";

const blank: AgentInput = {
  name: "",
  role: "specialist",
  description: "",
  instructions: "",
  avatar: { shape: "bloom", mood: "happy", color: "#a99bff" },
  model: null,
  skillIds: [],
};

/** `agent` is the one to edit, "new" starts a blank one, `null` is closed. */
export function AgentEditor({
  agent,
  onClose,
}: {
  agent: Agent | "new" | null;
  onClose: () => void;
}) {
  return (
    <Sheet open={agent !== null} onOpenChange={onClose}>
      <SheetContent className="overflow-y-auto bg-sidebar p-4 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetTitle>{agent === "new" ? "New agent" : "Edit agent"}</SheetTitle>
        <SheetDescription className="sr-only">
          How the agent looks, what it does and what it knows
        </SheetDescription>
        {agent && (
          <AgentForm
            key={agent === "new" ? "new" : agent.id}
            agent={agent === "new" ? undefined : agent}
            onDone={onClose}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function AgentForm({ agent, onDone }: { agent?: Agent; onDone: () => void }) {
  const [input, setInput] = useState<AgentInput>(agent ?? blank);
  const save = useSaveAgent();
  const remove = useRemoveAgent();
  const valid = agentInputSchema.safeParse(input);
  const set = (change: Partial<AgentInput>) =>
    setInput((current) => ({ ...current, ...change }));
  const error = save.error ?? remove.error;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!valid.success) return;
        save.mutate(
          { id: agent?.id, input: valid.data },
          { onSuccess: onDone },
        );
      }}
      className="flex flex-col gap-6"
    >
      <AvatarCreator
        value={input.avatar}
        onChange={(avatar) => set({ avatar })}
      />
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="agent-name">Name</FieldLabel>
          <Input
            id="agent-name"
            placeholder="Cloud engineer"
            autoComplete="off"
            maxLength={40}
            value={input.name}
            onChange={(event) => set({ name: event.target.value })}
          />
        </Field>
        <RoleField value={input.role} onChange={(role) => set({ role })} />
        <Field>
          <FieldLabel htmlFor="agent-description">Description</FieldLabel>
          <Input
            id="agent-description"
            placeholder="Helps with servers and deployments"
            autoComplete="off"
            maxLength={160}
            value={input.description}
            onChange={(event) => set({ description: event.target.value })}
          />
          <FieldDescription>
            The main agent reads this to decide when to ask for help.
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="agent-instructions">Instructions</FieldLabel>
          <Textarea
            id="agent-instructions"
            placeholder="How should this agent work?"
            maxLength={8_000}
            value={input.instructions}
            onChange={(event) => set({ instructions: event.target.value })}
            className="max-h-60 min-h-24"
          />
        </Field>
        <ModelField value={input.model} onChange={(model) => set({ model })} />
        <SkillsField
          value={input.skillIds}
          onChange={(skillIds) => set({ skillIds })}
        />
      </FieldGroup>
      {error && (
        <p role="alert" className="text-body-2-regular text-text-error-primary">
          {error.message}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={!valid.success || save.isPending}>
          {save.isPending ? "Saving…" : "Save agent"}
        </Button>
        {agent && (
          <Button
            variant="destructive"
            disabled={remove.isPending}
            onClick={() => remove.mutate(agent.id, { onSuccess: onDone })}
          >
            Delete
          </Button>
        )}
      </div>
    </form>
  );
}
