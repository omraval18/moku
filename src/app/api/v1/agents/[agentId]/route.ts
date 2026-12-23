import { z } from "zod";
import { agentInputSchema } from "@/modules/agents/contract";
import { agents } from "@/modules/agents/server";
import { idSchema, route } from "@/shared/server";

const params = z.object({ agentId: idSchema });

export const PUT = route(
  { params, body: agentInputSchema },
  ({ params, body }) => agents.update(params.agentId, body),
);

export const DELETE = route({ params }, ({ params }) =>
  agents.remove(params.agentId, { keepOne: true }),
);
