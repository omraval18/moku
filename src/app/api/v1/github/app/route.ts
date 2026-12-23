import { connectSchema } from "@/modules/github/contract";
import { startApp } from "@/modules/github/server";
import { route } from "@/shared/server";

export const POST = route({ body: connectSchema }, ({ body }) =>
  startApp(body.organization),
);
