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
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RepoField } from "@/modules/github/ui";
import { useSonar } from "@/modules/sonar/client";
import { useCreateProject, useProjects } from "../client";
import { createProjectSchema, type Project, projectColors } from "../contract";
import { ColorPicker } from "./color-picker";
import { colorOf } from "./project-tile";

export function AddProjectDialog({
  isOpen,
  onOpenChange,
  onCreated,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onCreated: (project: Project) => void;
}) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a project</DialogTitle>
          <DialogDescription>
            Moku works on one GitHub repo per project.
          </DialogDescription>
        </DialogHeader>
        <AddProjectForm onCreated={onCreated} />
      </DialogContent>
    </Dialog>
  );
}

const nameOf = (repo: string) => repo.split("/")[1]?.slice(0, 60) ?? "";

function AddProjectForm({
  onCreated,
}: {
  onCreated: (project: Project) => void;
}) {
  const [name, setName] = useState("");
  const [repo, setRepo] = useState("");
  const { data: projects = [] } = useProjects();
  const [avatar, setAvatar] = useState<string>(
    () =>
      projectColors.find((color) =>
        projects.every((project) => colorOf(project.avatar) !== color),
      ) ?? projectColors[0],
  );
  const { data: sonar } = useSonar();
  const create = useCreateProject();
  const input = createProjectSchema.safeParse({ name, repo, avatar });
  const repoCheck = createProjectSchema.shape.repo.safeParse(repo);
  const repoError = repo.includes("/") && repoCheck.error?.issues[0].message;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (input.success) create.mutate(input.data, { onSuccess: onCreated });
      }}
      className="contents"
    >
      <FieldGroup>
        <RepoField
          value={repo}
          error={repoError || undefined}
          onChange={(next) => {
            // Until the user writes a name, it follows the repo's.
            if (!name || name === nameOf(repo)) setName(nameOf(next));
            setRepo(next);
          }}
        />
        <Field>
          <FieldLabel htmlFor="project-name">Name</FieldLabel>
          <Input
            id="project-name"
            placeholder="Storefront"
            autoComplete="off"
            maxLength={60}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
        <ColorPicker name={name} value={avatar} onChange={setAvatar} />
        {sonar?.organization && (
          <FieldDescription>
            Moku sends the code to SonarQube Cloud to find its issues.
          </FieldDescription>
        )}
        {create.error && <FieldError>{create.error.message}</FieldError>}
      </FieldGroup>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={!input.success || create.isPending}>
          {create.isPending ? "Adding…" : "Add project"}
        </Button>
      </DialogFooter>
    </form>
  );
}
