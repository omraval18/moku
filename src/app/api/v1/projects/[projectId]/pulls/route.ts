import { z } from "zod";
import { openPulls } from "@/modules/github/server";
import { getProject } from "@/modules/projects/server";
import { idSchema, route } from "@/shared/server";

const params = z.object({ projectId: idSchema });

export const GET = route({ params }, async ({ params }) =>
  openPulls((await getProject(params.projectId)).repo),
);
