import type { Metadata } from "next";
import { LoginForm } from "@/modules/auth/ui";

export const metadata: Metadata = { title: "Log in · Moku" };

export default function LoginPage() {
  return <LoginForm />;
}
