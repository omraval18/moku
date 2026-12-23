import "server-only";
import type { ErrorCode } from "@/shared/api/contract";

/** An expected failure. Its message is shown to the client, so keep it safe. */
export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}
