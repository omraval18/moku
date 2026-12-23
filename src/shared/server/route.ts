import "server-only";
import type { ZodType, z } from "zod";
import type { ApiErrorBody, ErrorCode } from "@/shared/api/contract";
import { AppError } from "./errors";

const statusByCode: Record<ErrorCode, number> = {
  invalid_request: 400,
  unauthorized: 401,
  not_found: 404,
  conflict: 409,
  rate_limited: 429,
  model_not_configured: 503,
  internal: 500,
};

type Schemas = { params?: ZodType; query?: ZodType; body?: ZodType };
type Input<S extends Schemas> = {
  [K in keyof S]: S[K] extends ZodType ? z.output<S[K]> : never;
} & { request: Request };
type Context = { params: Promise<unknown> };

/**
 * Builds a route handler: parses the input, runs one service call and wraps the
 * result as `{ data }`. A `Response` passes through, no result becomes a 204.
 */
export function route<S extends Schemas>(
  schemas: S,
  run: (input: Input<S>) => Promise<unknown>,
  status = 200,
) {
  return async (request: Request, context: Context): Promise<Response> => {
    try {
      if (request.method !== "GET") rejectOtherSites(request);
      const input = await parseInput(schemas, request, context);
      const result = await run(input);
      if (result instanceof Response) return result;
      if (result === undefined) return new Response(null, { status: 204 });
      return Response.json({ data: result }, { status });
    } catch (error) {
      return errorResponse(error);
    }
  };
}

/** The cookie comes along, so a page on another site must not change anything. */
function rejectOtherSites({ headers }: Request) {
  const site = headers.get("sec-fetch-site");
  const origin = headers.get("origin");
  const isOwn = site
    ? site === "same-origin" || site === "none"
    : !origin || URL.parse(origin)?.host === headers.get("host");
  if (!isOwn) {
    throw new AppError("invalid_request", "Cross-origin requests are refused");
  }
}

async function parseInput<S extends Schemas>(
  { params, query, body }: S,
  request: Request,
  context: Context,
) {
  return {
    request,
    params: params && parse(params, await context.params),
    query:
      query &&
      parse(query, Object.fromEntries(new URL(request.url).searchParams)),
    body: body && parse(body, await readJson(request)),
  } as Input<S>;
}

function parse(schema: ZodType, value: unknown) {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const issues = result.error.issues.map(({ path, message }) => ({
    path,
    message,
  }));
  throw new AppError("invalid_request", issues[0].message, issues);
}

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new AppError("invalid_request", "The body must be valid JSON");
  }
}

function errorResponse(error: unknown) {
  const known = error instanceof AppError;
  if (!known) console.error(error);
  const { code, message, details } = known
    ? error
    : new AppError("internal", "Something went wrong");
  return Response.json(
    { error: { code, message, details } } satisfies ApiErrorBody,
    { status: statusByCode[code] },
  );
}
