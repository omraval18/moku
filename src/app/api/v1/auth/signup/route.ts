import { signUpSchema } from "@/modules/auth/contract";
import { remember, signUp } from "@/modules/auth/server";
import { route } from "@/shared/server";

export const POST = route(
  { body: signUpSchema },
  async ({ body }) => remember(await signUp(body)),
  201,
);
