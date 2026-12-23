"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import type { Scan, SonarConnection } from "../contract";

const key = ["sonar"];

/** A project's scan, or the one of a conversation's pull request. */
export type ScanRef = { projectId: string } | { taskId: string };
const pathOf = (ref: ScanRef) =>
  "taskId" in ref
    ? `/tasks/${ref.taskId}/scan`
    : `/projects/${ref.projectId}/scan`;
const scanKey = (ref: ScanRef) => [...key, "scan", pathOf(ref)];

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

/** Asks often only while something is going on. */
export const useScan = (ref: ScanRef) =>
  useQuery({
    queryKey: scanKey(ref),
    queryFn: ({ signal }) => api<Scan>(pathOf(ref), { signal }),
    refetchInterval: ({ state }) =>
      state.data?.state === "scanning" || state.data?.state === "waiting"
        ? 3_000
        : 60_000,
  });

export function useScanAgain(ref: ScanRef) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<Scan>(pathOf(ref), { method: "POST" }),
    onSuccess: (scan) => queryClient.setQueryData(scanKey(ref), scan),
  });
}
