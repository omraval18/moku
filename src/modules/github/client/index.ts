"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import type {
  AppForm,
  CreateIssue,
  GitHubConnection,
  Issue,
  Pull,
  Repo,
} from "../contract";

const key = ["github"];

/** Asks again when the user comes back from GitHub, where it is changed. */
export const useGitHub = () =>
  useQuery({
    queryKey: key,
    queryFn: ({ signal }) => api<GitHubConnection>("/github", { signal }),
    staleTime: 5_000,
    refetchOnWindowFocus: true,
  });

export function useIsGitHubReady() {
  const { data } = useGitHub();
  return Boolean(data?.installations.length);
}

/** Opens GitHub's page to register the app. GitHub only takes a form there. */
function openForm({ action, manifest }: AppForm) {
  const form = document.createElement("form");
  form.method = "post";
  form.action = action;
  const input = document.createElement("input");
  input.type = "hidden";
  input.name = "manifest";
  input.value = manifest;
  form.append(input);
  document.body.append(form);
  form.submit();
}

export const useConnectGitHub = () =>
  useMutation({
    mutationFn: (organization?: string) =>
      api<AppForm>("/github/app", { method: "POST", json: { organization } }),
    onSuccess: openForm,
  });

export function useDisconnectGitHub() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>("/github", { method: "DELETE" }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

export const useRepos = () =>
  useQuery({
    queryKey: [...key, "repos"],
    queryFn: ({ signal }) => api<Repo[]>("/github/repos", { signal }),
    enabled: useIsGitHubReady(),
    staleTime: 60_000,
  });

export const usePulls = (projectId: string) =>
  useQuery({
    queryKey: [...key, "pulls", projectId],
    queryFn: ({ signal }) =>
      api<Pull[]>(`/projects/${projectId}/pulls`, { signal }),
    enabled: useIsGitHubReady(),
    retry: false,
    staleTime: 30_000,
    // Stops by itself while the page is hidden.
    refetchInterval: 60_000,
  });

export const useCreateIssue = (projectId: string) =>
  useMutation({
    mutationFn: (json: CreateIssue) =>
      api<Issue>(`/projects/${projectId}/issues`, { method: "POST", json }),
  });
