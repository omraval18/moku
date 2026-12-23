import { requireUser } from "@/modules/auth/server";
import { streamNotifications } from "@/modules/notifications/server";
import { route } from "@/shared/server";

export const GET = route({}, async ({ request }) =>
  streamNotifications((await requireUser(request.headers)).id),
);
