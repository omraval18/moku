import { z } from "zod";
import { codeState, refreshCode } from "@/modules/code/server";
import { getProject } from "@/modules/projects/server";
import { idSchema, route } from "@/shared/server";

const params = z.object({ projectId: idSchema });

export const GET = route({ params }, async ({ params }) =>
  codeState(await getProject(params.projectId)),
);

export const POST = route({ params }, async ({ params }) => {
  const project = await getProject(params.projectId);
  await refreshCode(project);
  return codeState(project);
});
