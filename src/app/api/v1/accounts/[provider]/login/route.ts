import { z } from "zod";
import { providers } from "@/modules/accounts/contract";
import { cancelLogin, startLogin } from "@/modules/accounts/server";
import { route } from "@/shared/server";

const params = z.object({ provider: z.enum(providers) });

export const POST = route({ params }, async ({ params }) =>
  startLogin(params.provider),
);

export const DELETE = route({ params }, async ({ params }) =>
  cancelLogin(params.provider),
);
