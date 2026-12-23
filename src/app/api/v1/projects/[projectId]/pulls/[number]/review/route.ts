import { z } from "zod";
import { reviewPull } from "@/modules/conversation/server";
import { getProject } from "@/modules/projects/server";
import { idSchema, route } from "@/shared/server";

const params = z.object({
  projectId: idSchema,
  number: z.coerce.number().int().positive(),
});

export const POST = route(
  { params },
  async ({ params }) =>
    reviewPull(await getProject(params.projectId), params.number),
  201,
);
