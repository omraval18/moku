"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import type { Skill } from "../contract";
import type { AddFromLibrary, LibraryPreview, LibraryResult } from "../library";

export const useLibrarySearch = (q: string) =>
  useQuery({
    queryKey: ["skill-library", q],
    queryFn: ({ signal }) =>
      api<LibraryResult[]>(`/skill-library?${new URLSearchParams({ q })}`, {
        signal,
      }),
    enabled: q.length >= 2,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  });

export const useLibraryPreview = (id: string) =>
  useQuery({
    queryKey: ["skill-library", "preview", id],
    queryFn: ({ signal }) =>
      api<LibraryPreview>(
        `/skill-library/preview?${new URLSearchParams({ id })}`,
        { signal },
      ),
  });

export function useAddFromLibrary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (json: AddFromLibrary) =>
      api<Skill>("/skill-library/add", { method: "POST", json }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["skills"] }),
  });
}
