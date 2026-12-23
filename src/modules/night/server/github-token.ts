import "server-only";
import { repoToken } from "@/modules/github/server";

const tenMinutes = 600_000;

/**
 * Puts a token for the target repo where `gh` and git look for it. One from
 * the GitHub connection lasts an hour, so it is renewed all night.
 */
export async function keepGitHubToken(repo: string) {
  if (process.env.GH_TOKEN) return;
  const renew = async () => {
    process.env.GH_TOKEN = await repoToken(repo);
  };
  await renew();
  const report = (error: Error) =>
    console.error(`GitHub token not renewed: ${error.message}`);
  setInterval(() => renew().catch(report), tenMinutes).unref();
}
