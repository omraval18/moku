"use client";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Project } from "../contract";
import { ProjectAvatar } from "./project-avatar";

export function ProjectSelect({
  projects,
  value,
  onChange,
}: {
  projects: Project[];
  value: Project;
  onChange: (id: string) => void;
}) {
  return (
    <Select value={value.id} onValueChange={(id) => id && onChange(id)}>
      <SelectTrigger aria-label="Project" className="max-w-56 rounded-full">
        <SelectValue>
          <ProjectAvatar avatar={value.avatar} className="size-5" />
          <span className="truncate">{value.name}</span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        align="start"
        side="top"
        alignItemWithTrigger={false}
        className="w-auto max-w-72"
      >
        <SelectGroup>
          {projects.map((project) => (
            <SelectItem key={project.id} value={project.id}>
              <ProjectAvatar avatar={project.avatar} className="size-5" />
              <span className="truncate">{project.name}</span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
