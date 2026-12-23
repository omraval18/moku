import "server-only";
import type { NightJob } from "../../contract";
import type { Clerk, Worktrees } from "../../ports";
import { assertSafe, git, restore, unlock } from "../worktrees";
import { type Author, commit } from "./commit";
import { commentOnce, createDraft, findPullRequest, markReady } from "./github";

export type ClerkOptions = {
  /** `owner/name` of the target repo. */
  repo: string;
  worktrees: Worktrees;
  base?: string;
  /** Who commits. Git's own setting when left out. */
  author?: Author;
};

function body(job: NightJob) {
  const issues = job.issues.map((key) => `- \`${key}\``).join("\n");
  return `Moku fixed SonarQube issues in \`${job.file}\`.\n\n${issues}\n\nA person merges. This stays a draft until the quality gate passes.`;
}

export function createClerk(options: ClerkOptions): Clerk {
  const { repo, worktrees, base = "main", author } = options;

  return {
    async openPullRequest(job) {
      assertSafe(job, base);
      const dir = worktrees.path(job);
      await unlock(dir, job.branch);
      await restore(dir);
      await commit(dir, job, author);

      const sha = (await git(dir, "rev-parse", "HEAD")).trim();
      const ahead = await git(dir, "rev-list", `origin/${base}..HEAD`);
      if (!ahead.trim()) throw new Error("There is nothing to open a PR for");
      await git(dir, "push", "-q", "origin", `${sha}:refs/heads/${job.branch}`);

      const pr =
        (await findPullRequest(repo, job.branch, sha)) ??
        (await createDraft(repo, {
          head: job.branch,
          base,
          title: `Moku: fix SonarQube issues in ${job.file}`,
          body: body(job),
        }));
      return { pr, sha };
    },

    async finish(job, proof) {
      if (job.pr === null) throw new Error("The job has no pull request");
      const marker = `<!-- moku:${job.id}:${job.try} -->`;
      await commentOnce(repo, job.pr, marker, `PR ready.\n\n${proof}`);
      await markReady(repo, job.pr);
    },
  };
}
