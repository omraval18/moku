import "server-only";
import { sign } from "node:crypto";
import { AppError } from "@/shared/server";
import { requireApp, type StoredApp } from "./app";
import { request } from "./request";

const part = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

/** Proves to GitHub that this is the app. Good for nine minutes. */
export function appToken({ id, pem }: StoredApp) {
  const now = Math.floor(Date.now() / 1000);
  const claims = { iat: now - 60, exp: now + 540, iss: String(id) };
  const text = `${part({ alg: "RS256", typ: "JWT" })}.${part(claims)}`;
  return `${text}.${sign("RSA-SHA256", Buffer.from(text), pem).toString("base64url")}`;
}

type Token = { token: string; expires_at: string };
const tokens = new Map<string, Token>();
/** GitHub's tokens last an hour. Nobody gets one that is about to end. */
const minLeft = 30 * 60_000;

/** A token for one installation, or for a single repo of it. */
export async function installationToken(id: number, repo?: string) {
  const app = await requireApp();
  const key = `${app.id}/${id}/${repo ?? ""}`;
  const known = tokens.get(key);
  if (known && Date.parse(known.expires_at) - Date.now() > minLeft) {
    return known.token;
  }
  const fresh = await request<Token>(`/app/installations/${id}/access_tokens`, {
    token: appToken(app),
    json: repo ? { repositories: [repo] } : {},
  });
  tokens.set(key, fresh);
  return fresh.token;
}

/** A token that opens `owner/name` and nothing else. */
export async function repoToken(fullName: string) {
  const app = await requireApp();
  const { id } = await request<{ id: number }>(
    `/repos/${fullName}/installation`,
    { token: appToken(app) },
  ).catch((error) => {
    if (!(error instanceof AppError) || error.code !== "not_found") throw error;
    throw new AppError(
      "not_found",
      `Moku has no access to ${fullName}. Add the repo in Settings.`,
    );
  });
  return installationToken(id, fullName.split("/")[1]);
}
