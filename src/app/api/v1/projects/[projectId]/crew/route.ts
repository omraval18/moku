import { z } from "zod";
import { crewInputSchema } from "@/modules/agents/contract";
import { getCrew, setCrew } from "@/modules/agents/server";
import { getProject } from "@/modules/projects/server";
import { idSchema, route } from "@/shared/server";

const params = z.object({ projectId: idSchema });

export const GET = route({ params }, async ({ params }) => {
  const project = await getProject(params.projectId);
  return getCrew(project.id);
});

export const PUT = route(
  { params, body: crewInputSchema },
  async ({ params, body }) => {
    const project = await getProject(params.projectId);
    return setCrew(project.id, body);
  },
);
