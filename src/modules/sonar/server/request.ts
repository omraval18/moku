import "server-only";
import { AppError } from "@/shared/server";

export const sonarUrl = "https://sonarcloud.io";

/** Carries the path, the status and SonarQube's own words, never the token. */
export class SonarError extends Error {
  constructor(
    path: string,
    readonly status: number | null,
    readonly words = "",
  ) {
    super(`SonarQube ${path} failed: ${words || (status ?? "no response")}`);
  }

  /** Worth trying again: network trouble, rate limit or a server fault. */
  get temporary() {
    return this.status === null || this.status === 429 || this.status >= 500;
  }

  /** As a sentence for the user. */
  toAppError() {
    if (this.status === 401) {
      return new AppError(
        "invalid_request",
        "SonarQube refuses the token. Connect it again in Settings.",
      );
    }
    return this.temporary
      ? new AppError("internal", "SonarQube does not answer. Try again.")
      : new AppError(
          "invalid_request",
          `SonarQube refused: ${this.words || this.status}`,
        );
  }
}

export type SonarRequest = (
  path: string,
  params: Record<string, string>,
  method?: "GET" | "POST",
) => Promise<unknown>;

export function createRequest(config: {
  token: string;
  url?: string;
  fetch?: typeof fetch;
}): SonarRequest {
  const { token, url = sonarUrl, fetch: send = fetch } = config;

  return async (path, params, method = "GET") => {
    const target = new URL(path, url);
    target.search = new URLSearchParams(params).toString();
    const response = await send(target, {
      method,
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
    }).catch(() => {
      throw new SonarError(path, null);
    });
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      const words = String(body?.errors?.[0]?.msg ?? "").slice(0, 300);
      throw new SonarError(path, response.status, words);
    }
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  };
}
