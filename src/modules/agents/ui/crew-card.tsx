"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FactCard } from "@/shared/ui/fact-card";
import { useCrew } from "../client";
import { roleNames } from "../contract";
import { AgentAvatar } from "./agent-avatar";
import { CrewEditor } from "./crew-editor";

/** Who works on the project, main agent first. */
export function CrewCard({ projectId }: { projectId: string }) {
  const { crew, members, error } = useCrew(projectId);
  const [isEditing, setIsEditing] = useState(false);
  if (error) {
    return (
      <p role="alert" className="text-body-2-regular text-text-error-primary">
        {error.message}
      </p>
    );
  }
  if (!crew || !members.length) return null;
  return (
    <FactCard>
      <div className="flex flex-col gap-2.5 py-3">
        <div className="flex items-center justify-between">
          <h3 className="text-caption-1-medium text-text-secondary">Crew</h3>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditing(true)}
          >
            Edit crew
          </Button>
        </div>
        {members.map((agent, index) => (
          <div key={agent.id} className="flex items-center gap-2.5">
            <AgentAvatar avatar={agent.avatar} className="size-7" />
            <span className="min-w-0 flex-1 truncate text-body-medium">
              {agent.name}
            </span>
            <span className="text-caption-1-medium text-text-secondary">
              {index === 0 ? "Main agent" : roleNames[agent.role]}
            </span>
          </div>
        ))}
      </div>
      <CrewEditor
        projectId={projectId}
        crew={crew}
        isOpen={isEditing}
        onClose={() => setIsEditing(false)}
      />
    </FactCard>
  );
}
