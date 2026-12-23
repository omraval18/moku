import { agentInputSchema } from "@/modules/agents/contract";
import { agents } from "@/modules/agents/server";
import { route } from "@/shared/server";

export const GET = route({}, agents.list);

export const POST = route(
  { body: agentInputSchema },
  ({ body }) => agents.create(body),
  201,
);
