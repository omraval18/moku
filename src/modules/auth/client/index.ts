"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import type { AuthState, Login, SignUp, User } from "../contract";

export const useAuth = () =>
  useQuery({
    queryKey: ["auth"],
    queryFn: ({ signal }) => api<AuthState>("/auth", { signal }),
    staleTime: Number.POSITIVE_INFINITY,
  });

export const useLogin = () =>
  useMutation({
    mutationFn: (json: Login) =>
      api<User>("/auth/login", { method: "POST", json }),
  });

export const useSignUp = () =>
  useMutation({
    mutationFn: (json: SignUp) =>
      api<User>("/auth/signup", { method: "POST", json }),
  });

/** Loads the page anew, so nothing of the old login stays in memory. */
export const useLogout = () =>
  useMutation({
    mutationFn: () => api<void>("/auth", { method: "DELETE" }),
    onSuccess: () => window.location.assign("/login"),
  });

/** Opens the page the user wanted before the login, if it is one of ours. */
export function enterApp() {
  const next = new URLSearchParams(window.location.search).get("next") ?? "/";
  const url = new URL(next, window.location.origin);
  const isOurs = url.origin === window.location.origin;
  window.location.assign(isOurs ? url.pathname + url.search : "/");
}
