import "server-only";
import { AppError } from "@/shared/server";
import type { GitHubConnection, Installation, Repo } from "../contract";
import {
  forgetApp,
  installUrl,
  requireApp,
  type StoredApp,
  storedApp,
} from "./app";
import { request } from "./request";
import { appToken, installationToken } from "./token";

type RawInstallation = {
  id: number;
  account: { login: string; avatar_url: string };
  repository_selection: "all" | "selected";
  html_url: string;
  suspended_at: string | null;
};
type RawRepo = {
  full_name: string;
  private: boolean;
  archived: boolean;
  pushed_at: string | null;
};

async function installationsOf(app: StoredApp): Promise<Installation[]> {
  const all = await request<RawInstallation[]>(
    "/app/installations?per_page=100",
    { token: appToken(app) },
  );
  return all
    .filter((item) => !item.suspended_at)
    .map((item) => ({
      id: item.id,
      login: item.account.login,
      avatarUrl: item.account.avatar_url,
      repos: item.repository_selection,
      manageUrl: item.html_url,
    }));
}

export async function getConnection(): Promise<GitHubConnection> {
  const stored = await storedApp();
  if (!stored) return { app: null, installations: [] };
  const { name, html_url: url } = stored;
  const app = { name, url, installUrl: installUrl(stored) };
  try {
    return { app, installations: await installationsOf(stored) };
  } catch (error) {
    if (!(error instanceof AppError)) throw error;
    return { app, installations: [], problem: error.message };
  }
}

/** Takes the app out of every account, then forgets its key. */
export async function disconnect() {
  const app = await storedApp();
  if (!app) return;
  // An app that was deleted on GitHub has nothing left to take out.
  const installations = await installationsOf(app).catch(() => []);
  for (const { id } of installations) {
    const token = appToken(app);
    await request(`/app/installations/${id}`, { token, method: "DELETE" });
  }
  await forgetApp();
}

const perPage = 100;
const maxPages = 5;

/** The repos the user let the app into, the last changed first. */
export async function listRepos(): Promise<Repo[]> {
  const installations = await installationsOf(await requireApp());
  const lists = await Promise.all(installations.map(({ id }) => reposOf(id)));
  return lists
    .flat()
    .filter((repo) => !repo.archived)
    .sort((a, b) => (b.pushed_at ?? "").localeCompare(a.pushed_at ?? ""))
    .map((repo) => ({ name: repo.full_name, isPrivate: repo.private }));
}

async function reposOf(installation: number) {
  const token = await installationToken(installation);
  const repos: RawRepo[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const path = `/installation/repositories?per_page=${perPage}&page=${page}`;
    const { repositories } = await request<{ repositories: RawRepo[] }>(path, {
      token,
    });
    repos.push(...repositories);
    if (repositories.length < perPage) break;
  }
  return repos;
}
