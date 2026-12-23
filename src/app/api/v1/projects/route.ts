import { createProjectSchema } from "@/modules/projects/contract";
import { createProject, listProjects } from "@/modules/projects/server";
import { route } from "@/shared/server";

export const GET = route({}, listProjects);

export const POST = route(
  { body: createProjectSchema },
  ({ body }) => createProject(body),
  201,
);
