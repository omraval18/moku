import "server-only";
import { AppError } from "@/shared/server";
import type { CreateIssue, Issue, Pull, PullState } from "../contract";
import { request } from "./request";
import { repoToken } from "./token";

const query = `query ($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    pullRequests(states: OPEN, first: 20, orderBy: { field: UPDATED_AT, direction: DESC }) {
      nodes {
        number title url isDraft headRefName reviewDecision
        commits(last: 1) { nodes { commit { statusCheckRollup { state } } } }
      }
    }
  }
}`;

type RawPull = {
  number: number;
  title: string;
  url: string;
  isDraft: boolean;
  headRefName: string;
  reviewDecision: string | null;
  commits: {
    nodes: { commit: { statusCheckRollup: { state: string } | null } }[];
  };
};
type Answer = {
  data?: { repository: { pullRequests: { nodes: RawPull[] } } | null };
};

/** The one thing about a pull request a person should know first. */
export function pullState(pull: RawPull): PullState {
  const checks = pull.commits.nodes[0]?.commit.statusCheckRollup?.state;
  if (checks === "FAILURE" || checks === "ERROR") return "failing";
  if (pull.reviewDecision === "CHANGES_REQUESTED") return "changes";
  if (checks === "PENDING" || checks === "EXPECTED") return "checking";
  if (pull.isDraft) return "draft";
  return pull.reviewDecision === "APPROVED" ? "approved" : "open";
}

/** Only when GitHub shows it to anyone. In doubt it counts as private. */
export const isPublicRepo = (repo: string) =>
  request<{ private: boolean }>(`/repos/${repo}`, {}).then(
    (found) => found.private === false,
    () => false,
  );

export async function openPulls(repo: string): Promise<Pull[]> {
  const [owner, name] = repo.split("/");
  const { data } = await request<Answer>("/graphql", {
    token: await repoToken(repo),
    json: { query, variables: { owner, name } },
  });
  if (!data?.repository) {
    throw new AppError("internal", "GitHub sent no pull requests.");
  }
  return data.repository.pullRequests.nodes.map((pull) => ({
    number: pull.number,
    title: pull.title,
    url: pull.url,
    state: pullState(pull),
    isMoku: pull.headRefName.startsWith("moku/"),
  }));
}

export async function createIssue(
  repo: string,
  { title, body, isFirst }: CreateIssue,
): Promise<Issue> {
  const issue = await request<{ number: number; html_url: string }>(
    `/repos/${repo}/issues`,
    {
      token: await repoToken(repo),
      json: { title, body, labels: isFirst ? ["moku"] : [] },
    },
  );
  return { number: issue.number, url: issue.html_url };
}

type NewPull = { head: string; base: string; title: string; body: string };

/** Runs `push`, then opens a draft for the branch or finds the open one. */
export async function openPull(
  repo: string,
  pull: NewPull,
  push: () => Promise<void>,
): Promise<Issue> {
  const token = await repoToken(repo);
  await push();
  const [owner] = repo.split("/");
  const query = new URLSearchParams({
    head: `${owner}:${pull.head}`,
    state: "open",
  });
  const path = `/repos/${repo}/pulls`;
  type Raw = { number: number; html_url: string };
  const [open] = await request<Raw[]>(`${path}?${query}`, { token });
  const create = (draft: boolean) =>
    request<Raw>(path, { token, json: { ...pull, draft } });
  // Free private repos have no drafts.
  const found = open ?? (await create(true).catch(() => create(false)));
  return { number: found.number, url: found.html_url };
}
