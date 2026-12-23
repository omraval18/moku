"use client";

import { PlusIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAgents, useSkills } from "../client";
import { type Agent, roleNames, type Skill } from "../contract";
import { AgentAvatar } from "./agent-avatar";
import { AgentEditor } from "./agent-editor";
import { LibraryDialog } from "./library-dialog";
import { SkillEditor } from "./skill-editor";

const card =
  "flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-border-button-default p-3 text-start outline-none transition-colors duration-150 hover:bg-background-tertiary-default/50 focus-visible:ring-2 focus-visible:ring-ring";

/** Every agent and skill of this install. Projects pick from these. */
export function AgentsView() {
  const agents = useAgents();
  const skills = useSkills();
  const [agent, setAgent] = useState<Agent | "new" | null>(null);
  const [skill, setSkill] = useState<Skill | "new" | null>(null);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 [scrollbar-width:thin]">
      <div className="mx-auto flex max-w-188 flex-col gap-8 pt-2">
        <Section
          title="Agents"
          description="Each one has its own role, skills, instructions and model."
          action="New agent"
          onAdd={() => setAgent("new")}
          isLoading={agents.isPending}
          error={agents.error}
        >
          {agents.data?.map((item) => (
            <button
              key={item.id}
              type="button"
              className={card}
              onClick={() => setAgent(item)}
            >
              <AgentAvatar avatar={item.avatar} className="size-12" />
              <CardText title={item.name} label={roleNames[item.role]}>
                {item.description}
              </CardText>
            </button>
          ))}
        </Section>
        <Section
          title="Skills"
          description="Know-how you write once and give to the agents that need it."
          action="New skill"
          onAdd={() => setSkill("new")}
          extra={
            <Button variant="outline" onClick={() => setIsLibraryOpen(true)}>
              Browse skills.sh
            </Button>
          }
          isLoading={skills.isPending}
          error={skills.error}
        >
          {skills.data?.map((item) => (
            <button
              key={item.id}
              type="button"
              className={card}
              onClick={() => setSkill(item)}
            >
              <CardText title={item.name} label={item.source && "skills.sh"}>
                {item.description}
              </CardText>
            </button>
          ))}
        </Section>
      </div>
      <AgentEditor agent={agent} onClose={() => setAgent(null)} />
      <LibraryDialog
        isOpen={isLibraryOpen}
        onClose={() => setIsLibraryOpen(false)}
      />
      <SkillEditor skill={skill} onClose={() => setSkill(null)} />
    </div>
  );
}

function CardText({
  title,
  label,
  children,
}: {
  title: string;
  label?: string;
  children: ReactNode;
}) {
  return (
    <span className="min-w-0 flex-1">
      <span className="flex items-baseline gap-2">
        <span className="truncate text-body-medium">{title}</span>
        {label && (
          <span className="shrink-0 text-caption-1-medium text-text-secondary">
            {label}
          </span>
        )}
      </span>
      <span className="line-clamp-2 text-body-2-regular text-text-secondary">
        {children}
      </span>
    </span>
  );
}

function Section({
  title,
  description,
  action,
  onAdd,
  extra,
  isLoading,
  error,
  children,
}: {
  title: string;
  description: string;
  action: string;
  onAdd: () => void;
  extra?: ReactNode;
  isLoading: boolean;
  error: Error | null;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-56 flex-1">
          <h2 className="text-headline-semibold">{title}</h2>
          <p className="text-body-2-regular text-text-secondary">
            {description}
          </p>
        </div>
        {extra}
        <Button variant="outline" onClick={onAdd}>
          <PlusIcon />
          {action}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-body-2-regular text-text-error-primary">
          {error.message}
        </p>
      )}
      {isLoading ? (
        <Skeleton className="h-40 rounded-2xl" />
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">{children}</div>
      )}
    </section>
  );
}
