"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import type { Agent, AgentInput, Crew, Skill, SkillInput } from "../contract";

export { setWorking, useThought, useWorkingAgent } from "./working";

const crewKey = (projectId?: string) =>
  projectId ? ["crews", projectId] : ["crews"];

const useList = <T>(path: string) =>
  useQuery({
    queryKey: [path],
    queryFn: ({ signal }) => api<T[]>(`/${path}`, { signal }),
  });

export const useAgents = () => useList<Agent>("agents");
export const useSkills = () => useList<Skill>("skills");

/** Creates without an `id`, else replaces. */
function useSave<Input, Item>(path: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: Input }) =>
      id
        ? api<Item>(`/${path}/${id}`, { method: "PUT", json: input })
        : api<Item>(`/${path}`, { method: "POST", json: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [path] }),
  });
}

function useRemove(path: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api<void>(`/${path}/${id}`, { method: "DELETE" }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: [path] }),
        queryClient.invalidateQueries({ queryKey: crewKey() }),
      ]),
  });
}

export const useSaveAgent = () => useSave<AgentInput, Agent>("agents");
export const useSaveSkill = () => useSave<SkillInput, Skill>("skills");
export const useRemoveAgent = () => useRemove("agents");
export const useRemoveSkill = () => useRemove("skills");

/** The project's agents, the main one first. */
export function useCrew(projectId: string) {
  const agents = useAgents();
  const crew = useQuery({
    queryKey: crewKey(projectId),
    queryFn: ({ signal }) =>
      api<Crew>(`/projects/${projectId}/crew`, { signal }),
  });
  const ids = crew.data ? [crew.data.mainId, ...crew.data.subagentIds] : [];
  const members = ids.flatMap(
    (id) => agents.data?.filter((agent) => agent.id === id) ?? [],
  );
  return { crew: crew.data, members, error: crew.error ?? agents.error };
}

export function useSaveCrew(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (crew: Crew) =>
      api<Crew>(`/projects/${projectId}/crew`, { method: "PUT", json: crew }),
    onSuccess: (crew) => queryClient.setQueryData(crewKey(projectId), crew),
  });
}
