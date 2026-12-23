import "server-only";
import { AppError } from "@/shared/server";
import { request } from "./request";
import { repoToken } from "./token";

type RawPull = {
  title: string;
  html_url: string;
  state: string;
  commits: number;
  head: { sha: string; ref: string; repo: { full_name: string } | null };
  base: { ref: string; sha: string };
};

/** What it takes to look at a pull request, and where it left its base. */
export async function pullDetails(repo: string, number: number) {
  const token = await repoToken(repo);
  const pull = await request<RawPull>(`/repos/${repo}/pulls/${number}`, {
    token,
  });
  if (pull.state !== "open") {
    throw new AppError("conflict", `Pull request #${number} is not open.`);
  }
  const { head, base } = pull;
  const { merge_base_commit } = await request<{
    merge_base_commit: { sha: string };
  }>(`/repos/${repo}/compare/${base.sha}...${head.sha}?per_page=1`, { token });
  return {
    title: pull.title,
    url: pull.html_url,
    commits: pull.commits,
    commit: head.sha,
    branch: head.ref,
    /** Moku can only push to the repo itself. */
    isFork: head.repo?.full_name.toLowerCase() !== repo.toLowerCase(),
    base: merge_base_commit.sha,
    baseBranch: base.ref,
  };
}
export type PullDetails = Awaited<ReturnType<typeof pullDetails>>;

/** A comment under the pull request. It neither approves nor blocks it. */
export const postReview = async (repo: string, number: number, body: string) =>
  request<{ html_url: string }>(`/repos/${repo}/pulls/${number}/reviews`, {
    token: await repoToken(repo),
    json: { event: "COMMENT", body: body.slice(0, 60_000) },
  }).then(({ html_url: url }) => ({ url }));
