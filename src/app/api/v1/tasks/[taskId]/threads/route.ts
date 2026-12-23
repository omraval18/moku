import { listThreads } from "@/modules/conversation/server";
import { route } from "@/shared/server";
import { taskParams } from "../params";

export const GET = route({ params: taskParams }, ({ params }) =>
  listThreads(params.taskId),
);
