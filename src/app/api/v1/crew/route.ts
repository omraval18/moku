import { crewSchema } from "@/modules/accounts/contract";
import { getCrew, setCrew } from "@/modules/accounts/server";
import { route } from "@/shared/server";

export const GET = route({}, getCrew);

export const PUT = route({ body: crewSchema }, ({ body }) => setCrew(body));
