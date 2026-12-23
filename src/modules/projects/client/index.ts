"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import type { CreateProject, Project } from "../contract";

const projectsKey = ["projects"];

export function useProjects() {
  return useQuery({
    queryKey: projectsKey,
    queryFn: ({ signal }) => api<Project[]>("/projects", { signal }),
    staleTime: 60_000,
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateProject) =>
      api<Project>("/projects", { method: "POST", json: input }),
    onSuccess: (project) => {
      queryClient.setQueryData<Project[]>(projectsKey, (projects = []) => [
        ...projects,
        project,
      ]);
      return queryClient.invalidateQueries({ queryKey: projectsKey });
    },
  });
}
