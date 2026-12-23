import { searchLibrarySchema } from "@/modules/agents/library";
import { searchLibrary } from "@/modules/agents/server";
import { route } from "@/shared/server";

export const GET = route({ query: searchLibrarySchema }, ({ query }) =>
  searchLibrary(query.q),
);
