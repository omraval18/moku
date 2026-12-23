import "server-only";
import { z } from "zod";
import { type SonarIssue, sonarIssueSchema } from "../contract";
import type { SonarRequest } from "./request";

const issuesPage = z.object({
  paging: z.object({ total: z.number() }),
  issues: z.array(
    sonarIssueSchema
      .omit({ file: true, line: true })
      .extend({ component: z.string(), line: z.number().optional() }),
  ),
});

/** One page of a project's open issues. */
export async function searchIssues(
  request: SonarRequest,
  project: string,
  params: Record<string, string>,
): Promise<{ total: number; issues: SonarIssue[] }> {
  const { paging, issues } = issuesPage.parse(
    await request("/api/issues/search", {
      componentKeys: project,
      resolved: "false",
      ...params,
    }),
  );
  return {
    total: paging.total,
    issues: issues.map(({ component, line = null, ...issue }) => ({
      ...issue,
      file: component.slice(component.indexOf(":") + 1),
      line,
    })),
  };
}
