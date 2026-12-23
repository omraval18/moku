import { run } from "../worktrees";

async function gh(...args: string[]) {
  const result = await run("gh", args, {
    env: { ...process.env, GH_PROMPT_DISABLED: "1" },
  });
  if (result.code !== 0) {
    throw new Error(`gh ${args[0]} ${args[1]} failed: ${result.tail}`);
  }
  return result.stdout;
}

type Found = { number: number; state: string; headRefOid: string };

/** The branch's pull request: an open one, or a closed one of this commit. */
export async function findPullRequest(
  repo: string,
  branch: string,
  sha: string,
) {
  const list: Found[] = JSON.parse(
    await gh(
      ...["pr", "list", "--repo", repo, "--head", branch, "--state", "all"],
      ...["--json", "number,state,headRefOid"],
    ),
  );
  const found =
    list.find((pr) => pr.state === "OPEN") ??
    list.find((pr) => pr.headRefOid === sha);
  return found?.number;
}

export async function createDraft(
  repo: string,
  pr: { head: string; base: string; title: string; body: string },
) {
  const url = await gh(
    ...["pr", "create", "--repo", repo, "--draft"],
    ...["--head", pr.head, "--base", pr.base],
    ...["--title", pr.title, "--body", pr.body],
  );
  const number = url.match(/\/pull\/(\d+)/)?.[1];
  if (!number) throw new Error("gh did not return a pull request URL");
  return Number(number);
}

export async function commentOnce(
  repo: string,
  pr: number,
  marker: string,
  text: string,
) {
  const comments = await gh(
    ...["api", "--paginate", `repos/${repo}/issues/${pr}/comments`],
    ...["--jq", ".[].body"],
  );
  if (comments.includes(marker)) return;
  await gh(
    ...["pr", "comment", String(pr), "--repo", repo],
    ...["--body", `${marker}\n${text}`],
  );
}

/** `gh` succeeds on a pull request that is ready already. */
export async function markReady(repo: string, pr: number) {
  await gh("pr", "ready", String(pr), "--repo", repo);
}
