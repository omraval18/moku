import "server-only";
import { AppError } from "@/shared/server";

const api = "https://api.github.com";

/** One call to GitHub. A refusal becomes a sentence for the user. */
export async function request<T>(
  path: string,
  { token, json, method }: { token?: string; json?: unknown; method?: string },
): Promise<T> {
  const response = await fetch(`${api}${path}`, {
    method: method ?? (json ? "POST" : "GET"),
    headers: {
      accept: "application/vnd.github+json",
      "user-agent": "moku",
      "x-github-api-version": "2022-11-28",
      ...(token && { authorization: `Bearer ${token}` }),
    },
    body: json ? JSON.stringify(json) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  }).catch(() => {
    throw new AppError("internal", "GitHub does not answer. Try again.");
  });
  if (!response.ok) throw refusal(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

function refusal({ status, headers }: Response) {
  if (status === 429 || headers.get("x-ratelimit-remaining") === "0") {
    return new AppError("internal", "GitHub's hourly limit is used up.");
  }
  if (status === 401) {
    return new AppError("invalid_request", "GitHub no longer knows this app.");
  }
  if (status === 403) {
    return new AppError("invalid_request", "The GitHub app may not do this.");
  }
  if (status === 404) return new AppError("not_found", "GitHub can't find it.");
  return new AppError("internal", `GitHub refused (${status}).`);
}
