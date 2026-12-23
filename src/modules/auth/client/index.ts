"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { createAuthClient } from "better-auth/react";
import { api } from "@/shared/api/client";
import { type AuthState, authPath, type Login, type SignUp } from "../contract";

const client = createAuthClient({ basePath: authPath });

export const useAuth = () =>
  useQuery({
    queryKey: ["auth"],
    queryFn: ({ signal }) => api<AuthState>("/auth", { signal }),
    staleTime: Number.POSITIVE_INFINITY,
  });

type Answer = { error: { message?: string } | null };
async function check(answer: Promise<Answer>) {
  const { error } = await answer;
  if (error) throw new Error(error.message || "Something went wrong");
}

export const useLogin = () =>
  useMutation({
    mutationFn: (json: Login) => check(client.signIn.email(json)),
  });

export const useSignUp = () =>
  useMutation({
    mutationFn: (json: SignUp) => check(client.signUp.email(json)),
  });

/** Loads the page anew, so nothing of the old login stays in memory. */
export const useLogout = () =>
  useMutation({
    mutationFn: () => check(client.signOut()),
    onSuccess: () => window.location.assign("/login"),
  });

/** Opens the page the user wanted before the login, if it is one of ours. */
export function enterApp() {
  const next = new URLSearchParams(window.location.search).get("next") ?? "/";
  const url = new URL(next, window.location.origin);
  const isOurs = url.origin === window.location.origin;
  window.location.assign(isOurs ? url.pathname + url.search : "/");
}
