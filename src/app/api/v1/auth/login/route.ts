import { loginSchema } from "@/modules/auth/contract";
import { login, remember } from "@/modules/auth/server";
import { route } from "@/shared/server";

export const POST = route({ body: loginSchema }, async ({ body }) =>
  remember(await login(body)),
);
