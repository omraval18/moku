"use client";

import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { type AgentRole, agentRoles, roleNames } from "../contract";

const jobs: Record<AgentRole, string> = {
  coordinator: "Plans the work and hands parts to others.",
  implementer: "Writes the code change. The only role that may edit code.",
  reviewer: "Checks every change at night. Each reviewer must approve.",
  security: "Checks every change at night for security holes.",
  specialist: "Helps in conversations. Has no job at night.",
};

export function RoleField({
  value,
  onChange,
}: {
  value: AgentRole;
  onChange: (role: AgentRole) => void;
}) {
  return (
    <Field>
      <FieldLabel htmlFor="agent-role">Role</FieldLabel>
      <Select value={value} onValueChange={(role) => role && onChange(role)}>
        <SelectTrigger id="agent-role" className="w-full">
          <SelectValue>{roleNames[value]}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {agentRoles.map((role) => (
            <SelectItem key={role} value={role}>
              {roleNames[role]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldDescription>{jobs[value]}</FieldDescription>
    </Field>
  );
}
