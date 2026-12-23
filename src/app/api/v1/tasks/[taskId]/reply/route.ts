import { joinReply, stopReply } from "@/modules/conversation/server";
import { route } from "@/shared/server";
import { taskParams } from "../params";

export const GET = route({ params: taskParams }, async ({ params }) =>
  joinReply(params.taskId),
);

export const DELETE = route({ params: taskParams }, ({ params }) =>
  stopReply(params.taskId),
);
