import {
  API_BASE,
  type ApiData,
  apiErrorSchema,
  type ErrorCode,
} from "./contract";

export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** The login ended, or was ended elsewhere. */
function toLogin() {
  const { pathname, search } = window.location;
  if (pathname === "/login" || pathname === "/signup") return;
  const next = encodeURIComponent(pathname + search);
  window.location.assign(`/login?next=${next}`);
}

/** `fetch` that rejects with an `ApiError` on any failed response. */
export async function apiFetch(input: RequestInfo | URL, init?: RequestInit) {
  const response = await fetch(input, init);
  if (response.ok) return response;
  const body = apiErrorSchema.safeParse(
    await response.json().catch(() => null),
  );
  if (body.data?.error.code === "unauthorized") toLogin();
  throw body.success
    ? new ApiError(body.data.error.code, body.data.error.message)
    : new ApiError("internal", `Request failed (${response.status})`);
}

/** Calls the API and unwraps `{ data }`. A 204 resolves to `undefined`. */
export async function api<T>(
  path: string,
  { json, ...init }: RequestInit & { json?: unknown } = {},
): Promise<T> {
  const response = await apiFetch(`${API_BASE}${path}`, {
    ...init,
    ...(json !== undefined && {
      body: JSON.stringify(json),
      headers: { "content-type": "application/json" },
    }),
  });
  if (response.status === 204) return undefined as T;
  return ((await response.json()) as ApiData<T>).data;
}
