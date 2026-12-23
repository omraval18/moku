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
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RepoField } from "@/modules/github/ui";
import { characters } from "@/shared/ui/character";
import { useCreateProject, useProjects } from "../client";
import { createProjectSchema, type Project } from "../contract";
import { AvatarPicker } from "./avatar-picker";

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
      characters.find((key) => projects.every((p) => p.avatar !== key)) ??
      characters[0],
  );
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
        <AvatarPicker value={avatar} onChange={setAvatar} />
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
