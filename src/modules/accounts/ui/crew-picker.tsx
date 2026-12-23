"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Character, type CharacterName } from "@/shared/ui/character";
import { useCrew, useSetCrew } from "../client";
import { type Account, type Crew, providers } from "../contract";
import { planNames } from "./names";

const agents: {
  key: keyof Crew;
  name: string;
  job: string;
  character: CharacterName;
}[] = [
  { key: "scout", name: "Scout", job: "Finds the cause", character: "scout" },
  { key: "fixer", name: "Fixer", job: "Writes the code", character: "fixer" },
  {
    key: "reviewer",
    name: "Reviewer",
    job: "Checks the change",
    character: "tester",
  },
];

export function CrewPicker({ accounts }: { accounts: Account[] }) {
  const { data: crew, error } = useCrew();
  const save = useSetCrew();
  const failure = error ?? save.error;
  if (!crew) {
    return (
      failure && (
        <p role="alert" className="text-body-2-regular text-text-error-primary">
          {failure.message}
        </p>
      )
    );
  }
  const missing = providers.filter(
    (provider) =>
      Object.values(crew).includes(provider) &&
      accounts.find((a) => a.provider === provider)?.status !== "connected",
  );

  return (
    <section aria-label="Plan for each agent" className="flex flex-col gap-3">
      <h3 className="text-body-medium">Who uses which plan</h3>
      {agents.map(({ key, name, job, character }) => (
        <div key={key} className="flex items-center gap-2.5">
          <Character name={character} className="size-9" />
          <div className="min-w-0 flex-1">
            <p className="text-body-medium">{name}</p>
            <p className="truncate text-body-2-regular text-text-secondary">
              {job}
            </p>
          </div>
          <ToggleGroup
            aria-label={`Plan for ${name}`}
            variant="outline"
            spacing={0}
            value={[crew[key]]}
            // Pressing the current plan again would leave none.
            onValueChange={([provider]) =>
              provider && save.mutate({ ...crew, [key]: provider })
            }
          >
            {providers.map((provider) => (
              <ToggleGroupItem
                key={provider}
                value={provider}
                className="cursor-pointer aria-pressed:bg-primary aria-pressed:text-primary-foreground"
              >
                {planNames[provider]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      ))}
      {missing.map((provider) => (
        <p
          key={provider}
          role="alert"
          className="text-body-2-regular text-text-error-primary"
        >
          {planNames[provider]} isn't connected, so its agents can't run.
        </p>
      ))}
      {crew.fixer === crew.reviewer && (
        <p className="text-body-2-regular text-text-secondary">
          Fixer and Reviewer use the same plan, so a model reviews its own work.
        </p>
      )}
      {failure && (
        <p role="alert" className="text-body-2-regular text-text-error-primary">
          {failure.message}
        </p>
      )}
    </section>
  );
}
