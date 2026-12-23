import { joinThread, stopThread } from "@/modules/conversation/server";
import { route } from "@/shared/server";
import { threadParams } from "../params";

export const GET = route({ params: threadParams }, ({ params }) =>
  joinThread(params.taskId, params.threadId),
);

export const DELETE = route({ params: threadParams }, ({ params }) =>
  stopThread(params.taskId, params.threadId),
);
