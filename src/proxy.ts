import { type NextRequest, NextResponse } from "next/server";
import { hasUsers, sessionCookie, userOf } from "@/modules/auth/server";
import type { ApiErrorBody } from "@/shared/api/contract";

const screens = ["/login", "/signup"];
/** What the login screens need. It holds no data of the user. */
const open =
  /^\/(_next|brand|characters|api\/v1\/auth)\/|^\/(icon\.svg|api\/v1\/auth)$/;

/** Lets nobody but people with an account in. */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (open.test(pathname)) return NextResponse.next();

  const user = await userOf(request.cookies.get(sessionCookie)?.value);
  const isScreen = screens.includes(pathname);
  const go = (path: string) =>
    NextResponse.redirect(new URL(path, request.nextUrl));

  if (user) return isScreen ? go("/") : NextResponse.next();
  if (pathname.startsWith("/api/")) {
    const error = { code: "unauthorized", message: "Log in first." } as const;
    return NextResponse.json({ error } satisfies ApiErrorBody, { status: 401 });
  }
  if (pathname === "/signup") return NextResponse.next();
  // On a new install there is nobody to log in yet.
  if (!(await hasUsers())) return go("/signup");
  if (isScreen) return NextResponse.next();
  const next =
    pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
  return go(`/login${next}`);
}
