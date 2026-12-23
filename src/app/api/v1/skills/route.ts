import { skillInputSchema } from "@/modules/agents/contract";
import { skills } from "@/modules/agents/server";
import { route } from "@/shared/server";

export const GET = route({}, skills.list);

export const POST = route(
  { body: skillInputSchema },
  ({ body }) => skills.create(body),
  201,
);
