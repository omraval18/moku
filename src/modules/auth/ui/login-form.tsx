"use client";

import { useLogin } from "../client";
import { loginSchema } from "../contract";
import { AuthForm } from "./auth-form";
import { TextField } from "./text-field";
import { useForm } from "./use-form";

export function LoginForm() {
  const login = useLogin();
  const form = useForm(loginSchema, { email: "", password: "" }, login);

  return (
    <AuthForm
      title="Welcome back"
      description="See what the crew fixed while you slept."
      submit="Log in"
      busy={login.isSuccess ? "You're in" : "Logging in…"}
      isBusy={form.isBusy}
      error={form.error}
      onSubmit={form.submit}
      other={{
        text: "New to Moku?",
        label: "Create an account",
        href: "/signup",
      }}
    >
      <TextField
        {...form.field("email")}
        label="Email"
        type="email"
        autoComplete="username"
        placeholder="you@example.com"
      />
      <TextField
        {...form.field("password")}
        label="Password"
        type="password"
        autoComplete="current-password"
      />
    </AuthForm>
  );
}
