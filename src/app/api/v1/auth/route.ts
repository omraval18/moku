import { authState, forget } from "@/modules/auth/server";
import { route } from "@/shared/server";

export const GET = route({}, authState);
export const DELETE = route({}, forget);
