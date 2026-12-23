import { requireUser } from "@/modules/auth/server";
import {
  listThreadMessages,
  sendMessageSchema,
  sendToThread,
} from "@/modules/conversation/server";
import { route } from "@/shared/server";
import { threadParams } from "../params";

export const GET = route({ params: threadParams }, ({ params }) =>
  listThreadMessages(params.taskId, params.threadId),
);

export const POST = route(
  { params: threadParams, body: sendMessageSchema },
  async ({ params: { taskId, threadId }, body, request }) => {
    const { id } = await requireUser(request.headers);
    return sendToThread(taskId, threadId, body, id);
  },
);
