import { authState } from "@/modules/auth/server";
import { route } from "@/shared/server";

export const GET = route({}, ({ request }) => authState(request.headers));
