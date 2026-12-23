import "server-only";
import { z } from "zod";

/** Ids double as file names, so anything that could form a path is rejected. */
export const idSchema = z.string().regex(/^[\w-]{1,64}$/, "Invalid id");

export const newId = () => crypto.randomUUID();
