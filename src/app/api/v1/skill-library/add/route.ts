import { addFromLibrarySchema } from "@/modules/agents/library";
import { addSkill } from "@/modules/agents/server";
import { route } from "@/shared/server";

export const POST = route(
  { body: addFromLibrarySchema },
  ({ body }) => addSkill(body),
  201,
);
