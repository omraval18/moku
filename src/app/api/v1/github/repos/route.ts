import { listRepos } from "@/modules/github/server";
import { route } from "@/shared/server";

export const GET = route({}, listRepos);
