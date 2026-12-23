import { z } from "zod";
import { createIssueSchema } from "@/modules/github/contract";
import { createIssue } from "@/modules/github/server";
import { getProject } from "@/modules/projects/server";
import { idSchema, route } from "@/shared/server";

const params = z.object({ projectId: idSchema });

export const POST = route(
  { params, body: createIssueSchema },
  async ({ params, body }) =>
    createIssue((await getProject(params.projectId)).repo, body),
  201,
);
