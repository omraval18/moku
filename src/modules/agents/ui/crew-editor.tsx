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
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAgents, useSaveCrew } from "../client";
import type { Crew } from "../contract";
import { AgentAvatar } from "./agent-avatar";
import { CheckRow } from "./check-row";

type Props = { projectId: string; crew: Crew; onClose: () => void };

export function CrewEditor({ isOpen, ...props }: Props & { isOpen: boolean }) {
  return (
    <Dialog open={isOpen} onOpenChange={props.onClose}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Project crew</DialogTitle>
          <DialogDescription>
            The main agent answers you and may ask its subagents for help.
          </DialogDescription>
        </DialogHeader>
        <CrewForm {...props} />
      </DialogContent>
    </Dialog>
  );
}

function CrewForm({ projectId, crew, onClose }: Props) {
  const [draft, setDraft] = useState(crew);
  const { data: agents = [] } = useAgents();
  const save = useSaveCrew(projectId);
  const main = agents.find(({ id }) => id === draft.mainId);
  const picked = draft.subagentIds.filter((id) => id !== draft.mainId);
  const crewRoles = agents
    .filter(({ id }) => id === draft.mainId || picked.includes(id))
    .map(({ role }) => role);
  const canWorkNights =
    crewRoles.includes("implementer") &&
    (crewRoles.includes("reviewer") || crewRoles.includes("security"));

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate({ ...draft, subagentIds: picked }, { onSuccess: onClose });
      }}
      className="flex flex-col gap-5"
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="crew-main">Main agent</FieldLabel>
          <Select
            value={draft.mainId}
            onValueChange={(mainId) => mainId && setDraft({ ...draft, mainId })}
          >
            <SelectTrigger id="crew-main" className="w-full">
              <SelectValue>
                {main && (
                  <>
                    <AgentAvatar avatar={main.avatar} className="size-5" />
                    {main.name}
                  </>
                )}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {agents.map((agent) => (
                <SelectItem key={agent.id} value={agent.id}>
                  <AgentAvatar avatar={agent.avatar} className="size-5" />
                  {agent.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <FieldSet>
          <FieldLegend variant="label">Subagents</FieldLegend>
          <div className="flex flex-col gap-1">
            {agents
              .filter(({ id }) => id !== draft.mainId)
              .map(({ id, name, description, avatar }) => (
                <CheckRow
                  key={id}
                  title={name}
                  description={description}
                  media={<AgentAvatar avatar={avatar} className="size-9" />}
                  isChecked={picked.includes(id)}
                  onChange={(isChecked) =>
                    setDraft({
                      ...draft,
                      subagentIds: isChecked
                        ? [...picked, id]
                        : picked.filter((item) => item !== id),
                    })
                  }
                />
              ))}
          </div>
        </FieldSet>
        <Field>
          <FieldLabel htmlFor="crew-instructions">
            Project instructions
          </FieldLabel>
          <Textarea
            id="crew-instructions"
            placeholder="What should every agent know about this project?"
            maxLength={8_000}
            value={draft.instructions}
            onChange={(event) =>
              setDraft({ ...draft, instructions: event.target.value })
            }
            className="max-h-60 min-h-20"
          />
          <FieldDescription>
            Every agent in the crew gets these.
          </FieldDescription>
        </Field>
      </FieldGroup>
      {!canWorkNights && (
        <p className="text-body-2-regular text-text-secondary">
          To work at night, the crew needs an implementer and a reviewer or
          security agent.
        </p>
      )}
      {save.error && (
        <p role="alert" className="text-body-2-regular text-text-error-primary">
          {save.error.message}
        </p>
      )}
      <Button type="submit" disabled={save.isPending} className="self-start">
        {save.isPending ? "Saving…" : "Save crew"}
      </Button>
    </form>
  );
}
