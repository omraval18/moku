import { z } from "zod";
import { providers } from "@/modules/accounts/contract";
import { signOut } from "@/modules/accounts/server";
import { route } from "@/shared/server";

export const DELETE = route(
  { params: z.object({ provider: z.enum(providers) }) },
  ({ params }) => signOut(params.provider),
);
