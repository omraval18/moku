import { disconnect, getConnection } from "@/modules/github/server";
import { route } from "@/shared/server";

export const GET = route({}, getConnection);
export const DELETE = route({}, disconnect);
