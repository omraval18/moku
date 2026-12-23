import { requireUser } from "@/modules/auth/server";
import {
  listNotificationsSchema,
  readNotificationsSchema,
  removeNotificationsSchema,
} from "@/modules/notifications/contract";
import {
  listNotifications,
  readNotifications,
  removeNotifications,
} from "@/modules/notifications/server";
import { route } from "@/shared/server";

export const GET = route(
  { query: listNotificationsSchema },
  async ({ query, request }) =>
    listNotifications((await requireUser(request.headers)).id, query),
);

export const PATCH = route(
  { body: readNotificationsSchema },
  async ({ body, request }) =>
    readNotifications((await requireUser(request.headers)).id, body),
);

export const DELETE = route(
  { body: removeNotificationsSchema },
  async ({ body, request }) =>
    removeNotifications((await requireUser(request.headers)).id, body.keys),
);
