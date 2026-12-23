import { z } from "zod";
import { providers } from "@/modules/accounts/contract";
import { cancelLogin, connectAccount } from "@/modules/accounts/server";
import { route } from "@/shared/server";

const params = z.object({ provider: z.enum(providers) });

export const POST = route({ params }, async ({ params }) =>
  connectAccount(params.provider),
);

export const DELETE = route({ params }, async ({ params }) => {
  if (params.provider === "chatgpt") cancelLogin();
});
