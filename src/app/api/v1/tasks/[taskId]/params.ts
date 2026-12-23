import { z } from "zod";
import { idSchema } from "@/shared/server";

export const taskParams = z.object({ taskId: idSchema });
