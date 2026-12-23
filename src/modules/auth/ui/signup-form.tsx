"use client";

import { useAuth, useSignUp } from "../client";
import { minPassword, signUpSchema } from "../contract";
import { AuthForm } from "./auth-form";
import { TextField } from "./text-field";
import { useForm } from "./use-form";

const empty = { name: "", email: "", password: "", code: "" };

export function SignUpForm() {
  const rule = useAuth().data?.signUp;
  const signUp = useSignUp();
  const form = useForm(signUpSchema, empty, signUp);

  return (
    <AuthForm
      title="Join the night shift"
      description="Create your account, then hand the crew a repo."
      submit="Create account"
      busy={signUp.isSuccess ? "Welcome aboard" : "Creating your account…"}
      isBusy={form.isBusy}
      error={form.error}
      onSubmit={form.submit}
      other={{
        text: "Already have an account?",
        label: "Log in",
        href: "/login",
      }}
    >
      <TextField
        {...form.field("name")}
        label="Name"
        autoComplete="name"
        maxLength={60}
      />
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
        autoComplete="new-password"
        hint={`At least ${minPassword} characters.`}
      />
      {rule === "code" && (
        <TextField
          {...form.field("code")}
          label="Invite code"
          autoComplete="off"
          hint="Ask whoever set up this Moku. It is on their server."
        />
      )}
      {rule === "closed" && (
        <p className="text-body-regular text-text-secondary">
          This Moku takes no new accounts yet. Set{" "}
          <code className="font-mono">MOKU_INVITE_CODE</code> on the server and
          restart it.
        </p>
      )}
    </AuthForm>
  );
}
