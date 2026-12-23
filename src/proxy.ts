import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

const digest = (text: string) => createHash("sha256").update(text).digest();

/** The password of an `Authorization: Basic` header. The user name is ignored. */
function passwordOf(header: string | null) {
  const [scheme, value = ""] = header?.split(" ") ?? [];
  if (scheme?.toLowerCase() !== "basic") return "";
  const text = Buffer.from(value, "base64").toString();
  return text.slice(text.indexOf(":") + 1);
}

/**
 * Everyone who can open Moku can spend the owner's ChatGPT plan, so a server
 * asks for `MOKU_PASSWORD` and refuses to work without one.
 */
export function proxy(request: Request) {
  const expected = process.env.MOKU_PASSWORD;
  if (!expected) {
    if (process.env.NODE_ENV !== "production") return NextResponse.next();
    return new Response("Set MOKU_PASSWORD and restart Moku.", { status: 503 });
  }
  const given = passwordOf(request.headers.get("authorization"));
  if (timingSafeEqual(digest(given), digest(expected))) {
    return NextResponse.next();
  }
  return new Response("Password required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Moku", charset="UTF-8"' },
  });
}
