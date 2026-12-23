import type { Metadata } from "next";
import { SignUpForm } from "@/modules/auth/ui";

export const metadata: Metadata = { title: "Create account · Moku" };

export default function SignUpPage() {
  return <SignUpForm />;
}
