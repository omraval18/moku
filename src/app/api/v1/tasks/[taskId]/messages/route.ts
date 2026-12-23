import {
  listMessages,
  sendMessage,
  sendMessageSchema,
} from "@/modules/conversation/server";
import { route } from "@/shared/server";
import { taskParams } from "../params";

export const GET = route({ params: taskParams }, ({ params }) =>
  listMessages(params.taskId),
);

export const POST = route(
  { params: taskParams, body: sendMessageSchema },
  ({ params, body, request }) =>
    sendMessage(params.taskId, body.message, request.signal),
);
