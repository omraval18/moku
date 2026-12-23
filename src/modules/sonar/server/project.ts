import "server-only";
import { z } from "zod";
import { isPublicRepo } from "@/modules/github/server";
import type { StoredSonar } from "./connection";
import { createRequest, sonarUrl } from "./request";

const projectsPage = z.object({
  components: z.array(z.object({ key: z.string() })),
});

/** Keys are unique across all of SonarQube Cloud, so ours name their owner. */
const keyOf = (organization: string, repo: string) =>
  `${organization}_moku_${repo.replace("/", "_")}`.toLowerCase();

/**
 * The SonarQube project of a repo, created when it is missing. Nobody has to
 * import the repo there, or let SonarQube into GitHub.
 */
export async function ensureProject(
  { token, organization }: StoredSonar,
  repo: string,
  branch: string,
) {
  const request = createRequest({ token });
  const project = keyOf(organization.key, repo);
  const { components } = projectsPage.parse(
    await request("/api/projects/search", {
      organization: organization.key,
      projects: project,
    }),
  );
  if (components.some(({ key }) => key === project)) return project;

  await request(
    "/api/projects/create",
    {
      organization: organization.key,
      project,
      name: repo,
      // A private repo's code must never be readable on SonarQube.
      visibility: (await isPublicRepo(repo)) ? "public" : "private",
      newCodeDefinitionType: "previous_version",
      newCodeDefinitionValue: "previous_version",
    },
    "POST",
  );
  // Pull requests are compared with the branch of this name.
  await request(
    "/api/project_branches/rename",
    { project, name: branch },
    "POST",
  );
  return project;
}

export const issuesUrl = (project: string, pull?: number) =>
  `${sonarUrl}/project/issues?${new URLSearchParams({
    id: project,
    issueStatuses: "OPEN,CONFIRMED",
    ...(pull && { pullRequest: String(pull) }),
  })}`;
