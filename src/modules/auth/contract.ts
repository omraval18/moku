import { z } from "zod";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter your email address"));

export const minPassword = 10;

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password").max(200),
});

export const signUpSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(60),
  email,
  password: z
    .string()
    .min(minPassword, `Use at least ${minPassword} characters`)
    .max(200),
  /** Asked for when `signUp` is `code`. */
  code: z.string().trim().max(200).optional(),
});

export type Login = z.infer<typeof loginSchema>;
export type SignUp = z.infer<typeof signUpSchema>;
export type User = { id: string; name: string; email: string };

/** `code` asks for the invite code. `closed` takes nobody. */
export type SignUpRule = "open" | "code" | "closed";
export type AuthState = { user: User | null; signUp: SignUpRule };
