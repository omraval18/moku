import { z } from "zod";
import { skillInputSchema } from "@/modules/agents/contract";
import { removeSkill, skills } from "@/modules/agents/server";
import { idSchema, route } from "@/shared/server";

const params = z.object({ skillId: idSchema });

export const PUT = route(
  { params, body: skillInputSchema },
  ({ params, body }) => skills.update(params.skillId, body),
);

export const DELETE = route({ params }, ({ params }) =>
  removeSkill(params.skillId),
);
