import { libraryItemSchema } from "@/modules/agents/library";
import { previewSkill } from "@/modules/agents/server";
import { route } from "@/shared/server";

export const GET = route({ query: libraryItemSchema }, ({ query }) =>
  previewSkill(query.id),
);
