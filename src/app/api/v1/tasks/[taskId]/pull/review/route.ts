import { sendReview } from "@/modules/conversation/server";
import { route } from "@/shared/server";
import { taskParams } from "../../params";

export const POST = route({ params: taskParams }, ({ params }) =>
  sendReview(params.taskId),
);
