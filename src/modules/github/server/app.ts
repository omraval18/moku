import "server-only";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { AppError, jsonFile } from "@/shared/server";
import type { AppForm } from "../contract";
import { request } from "./request";

export type StoredApp = {
  id: number;
  slug: string;
  name: string;
  html_url: string;
  /** The private key. It never leaves the server. */
  pem: string;
};
type Stored = { app?: StoredApp; pending?: { state: string; until: number } };

const file = () => jsonFile<Stored>(["github"], {});
const hour = 3_600_000;

export const storedApp = async () => (await file().read()).app;
export const forgetApp = () => file().remove();

export async function requireApp() {
  const app = await storedApp();
  if (!app) throw new AppError("conflict", "Connect GitHub in Settings first.");
  return app;
}

export const appOrigin = () =>
  new URL(process.env.BETTER_AUTH_URL || "http://localhost:3000").origin;
export const installUrl = ({ slug }: StoredApp) =>
  `https://github.com/apps/${slug}/installations/new`;

/**
 * Every Moku registers a GitHub app of its own, so its key belongs to the
 * user, who picks the repos. https://docs.github.com/apps/sharing-github-apps
 */
export async function startApp(organization?: string): Promise<AppForm> {
  if (await storedApp()) {
    throw new AppError("conflict", "GitHub is connected already.");
  }
  const state = randomBytes(24).toString("base64url");
  const pending = { state, until: Date.now() + hour };
  await file().update((current) => ({ ...current, pending }));
  const owner = organization ? `organizations/${organization}/` : "";
  return {
    action: `https://github.com/${owner}settings/apps/new?state=${state}`,
    manifest: JSON.stringify(manifest()),
  };
}

function manifest() {
  const origin = appOrigin();
  return {
    // GitHub wants a name nobody else has. The user can change it there.
    name: `Moku ${randomBytes(3).toString("hex")}`,
    description: "Fixes SonarQube issues at night and opens pull requests.",
    url: "https://github.com/omraval18/moku",
    redirect_url: `${origin}/api/v1/github/callback`,
    setup_url: `${origin}/settings`,
    setup_on_update: true,
    public: false,
    // Moku asks GitHub itself. GitHub refuses a local address even here.
    hook_attributes: { url: "https://example.com/unused", active: false },
    default_permissions: {
      contents: "write",
      pull_requests: "write",
      issues: "write",
      checks: "read",
      statuses: "read",
    },
  };
}

/** Swaps GitHub's code for the app's key. Returns where to pick the repos. */
export async function finishApp(code: string, state: string) {
  const { pending, app: known } = await file().read();
  if (known || !pending || pending.until < Date.now()) {
    throw new AppError("invalid_request", "This connection has expired.");
  }
  const [given, expected] = [Buffer.from(state), Buffer.from(pending.state)];
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    throw new AppError(
      "invalid_request",
      "This connection was not started here.",
    );
  }
  const { id, slug, name, html_url, pem } = await request<StoredApp>(
    `/app-manifests/${code}/conversions`,
    { method: "POST" },
  );
  const app = { id, slug, name, html_url, pem };
  await file().update(() => ({ app }));
  return installUrl(app);
}
