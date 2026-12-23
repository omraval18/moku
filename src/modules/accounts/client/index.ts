"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import type { Account, DeviceLogin, PlanModel, Provider } from "../contract";

const accountsKey = ["accounts"];

/** Polls while a sign-in waits, so the row turns connected by itself. */
export function useAccounts() {
  return useQuery({
    queryKey: accountsKey,
    queryFn: ({ signal }) => api<Account[]>("/accounts", { signal }),
    refetchInterval: ({ state }) =>
      state.data?.some((account) => account.status === "pending")
        ? 2_000
        : false,
  });
}

/** The models of the connected plans. Asks again when a plan comes or goes. */
export function useModels() {
  const { data: accounts, error } = useAccounts();
  const connected = accounts
    ?.filter(({ status }) => status === "connected")
    .map(({ provider }) => provider);
  const models = useQuery({
    queryKey: ["models", connected],
    queryFn: ({ signal }) => api<PlanModel[]>("/models", { signal }),
    enabled: connected !== undefined,
    staleTime: 5 * 60_000,
  });
  return { data: models.data, error: error ?? models.error };
}

function useAccountChange<T>(change: (provider: Provider) => Promise<T>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSettled: () => queryClient.invalidateQueries({ queryKey: accountsKey }),
  });
}

export const useConnect = () =>
  useAccountChange((provider) =>
    api<DeviceLogin>(`/accounts/${provider}/login`, { method: "POST" }),
  );

export const useCancelConnect = () =>
  useAccountChange((provider) =>
    api<void>(`/accounts/${provider}/login`, { method: "DELETE" }),
  );

export const useSignOut = () =>
  useAccountChange((provider) =>
    api<void>(`/accounts/${provider}`, { method: "DELETE" }),
  );
