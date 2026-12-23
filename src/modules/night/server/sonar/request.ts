import "server-only";

/** Carries the path and status only, so the token never reaches a log. */
export class SonarError extends Error {
  constructor(
    path: string,
    readonly status: number | null,
  ) {
    super(`SonarQube ${path} failed: ${status ?? "no response"}`);
  }

  /** Worth trying again: network trouble, rate limit or a server fault. */
  get temporary() {
    return this.status === null || this.status === 429 || this.status >= 500;
  }
}

export function createRequest(config: {
  token: string;
  url?: string;
  fetch?: typeof fetch;
}) {
  const { token, url = "https://sonarcloud.io", fetch: send = fetch } = config;

  return async (path: string, params: Record<string, string>) => {
    const target = new URL(path, url);
    target.search = new URLSearchParams(params).toString();
    const response = await send(target, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(30_000),
    }).catch(() => {
      throw new SonarError(path, null);
    });
    if (!response.ok) throw new SonarError(path, response.status);
    return (await response.json()) as unknown;
  };
}
