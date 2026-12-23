import { refreshCode } from "@/modules/code/server";
import { createProjectSchema } from "@/modules/projects/contract";
import { createProject, listProjects } from "@/modules/projects/server";
import { scanState } from "@/modules/sonar/server";
import { route } from "@/shared/server";

export const GET = route({}, listProjects);

export const POST = route(
  { body: createProjectSchema },
  async ({ body }) => {
    const project = await createProject(body);
    // Goes on after the answer. The details panel shows how it went.
    void refreshCode(project).then(() => scanState(project));
    return project;
  },
  201,
);
