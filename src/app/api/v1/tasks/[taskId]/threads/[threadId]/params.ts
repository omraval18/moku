import { z } from "zod";
import { idSchema } from "@/shared/server";

export const threadParams = z.object({ taskId: idSchema, threadId: idSchema });
