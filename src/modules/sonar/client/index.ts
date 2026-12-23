"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import type { ProjectScan, SonarConnection } from "../contract";

const key = ["sonar"];
const scanKey = (projectId: string) => [...key, "scan", projectId];
const scanPath = (projectId: string) => `/projects/${projectId}/scan`;

export const useSonar = () =>
  useQuery({
    queryKey: [...key, "connection"],
    queryFn: ({ signal }) => api<SonarConnection>("/sonar", { signal }),
  });

type Change =
  | { method: "PUT"; json: { token: string } }
  | { method: "PATCH"; json: { organization: string } }
  | { method: "DELETE" };

/** Connects, picks another organization or disconnects. */
export function useChangeSonar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (change: Change) =>
      api<SonarConnection | undefined>("/sonar", change),
    // Every project's scan depends on the connection too.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

/** Polls only while something is going on. */
export const useProjectScan = (projectId: string) =>
  useQuery({
    queryKey: scanKey(projectId),
    queryFn: ({ signal }) => api<ProjectScan>(scanPath(projectId), { signal }),
    staleTime: 30_000,
    refetchInterval: ({ state }) =>
      state.data?.state === "scanning" || state.data?.state === "waiting"
        ? 3_000
        : 60_000,
  });

export function useScanAgain(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<ProjectScan>(scanPath(projectId), { method: "POST" }),
    onSuccess: (scan) => queryClient.setQueryData(scanKey(projectId), scan),
  });
}
