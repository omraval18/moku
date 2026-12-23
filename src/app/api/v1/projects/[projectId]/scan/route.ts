import { z } from "zod";
import { getProject } from "@/modules/projects/server";
import { scanAgain, scanState } from "@/modules/sonar/server";
import { idSchema, route } from "@/shared/server";

const params = z.object({ projectId: idSchema });

export const GET = route({ params }, async ({ params }) =>
  scanState(await getProject(params.projectId)),
);

export const POST = route({ params }, async ({ params }) =>
  scanAgain(await getProject(params.projectId)),
);
