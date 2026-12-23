import "server-only";
import { setTimeout as delay } from "node:timers/promises";
import { z } from "zod";
import { createRequest, SonarError } from "@/modules/sonar/server";
import { type SonarIssue, sonarIssueSchema } from "../../contract";
import type { Sonar } from "../../ports";

export type SonarConfig = {
  projectKey: string;
  organization: string;
  token: string;
  url?: string;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<unknown>;
};

const pageSize = 500;
const pollMs = 30_000;
const polls = 30;

const issuesPage = z.object({
  paging: z.object({ total: z.number() }),
  issues: z.array(
    sonarIssueSchema
      .omit({ file: true, line: true })
      .extend({ component: z.string(), line: z.number().optional() }),
  ),
});

const rulePage = z.object({
  rule: z.object({
    name: z.string(),
    htmlDesc: z.string().optional(),
    descriptionSections: z.array(z.object({ content: z.string() })).optional(),
  }),
});

const pullRequestsPage = z.object({
  pullRequests: z.array(
    z.object({
      commit: z.object({ sha: z.string() }).optional(),
      status: z.object({ qualityGateStatus: z.string().optional() }).optional(),
    }),
  ),
});

export function createSonar(config: SonarConfig): Sonar {
  const { projectKey, organization, sleep = delay } = config;
  const request = createRequest(config);

  /** The API serves at most 10,000 issues. */
  async function search(params: Record<string, string>) {
    const found: SonarIssue[] = [];
    for (let page = 1; page <= 10_000 / pageSize; page++) {
      const { paging, issues } = issuesPage.parse(
        await request("/api/issues/search", {
          componentKeys: projectKey,
          resolved: "false",
          ps: String(pageSize),
          p: String(page),
          ...params,
        }),
      );
      for (const { component, line = null, ...issue } of issues) {
        const file = component.slice(component.indexOf(":") + 1);
        found.push({ ...issue, file, line });
      }
      if (page * pageSize >= paging.total) break;
    }
    return found;
  }

  async function status(sha: string) {
    const { pullRequests } = pullRequestsPage.parse(
      await request("/api/project_pull_requests/list", { project: projectKey }),
    );
    const match = pullRequests.find((item) => item.commit?.sha === sha);
    return match?.status?.qualityGateStatus;
  }

  return {
    openIssues: () => search({}),
    pullRequestIssues: (pr) => search({ pullRequest: String(pr) }),

    async ruleText(rule) {
      const { rule: found } = rulePage.parse(
        await request("/api/rules/show", { key: rule, organization }),
      );
      const sections = found.descriptionSections?.map((item) => item.content);
      const html = found.htmlDesc ?? sections?.join("\n") ?? "";
      const text = html.replace(/<[^>]*>/g, "").replace(/\n{3,}/g, "\n\n");
      return `${found.name}\n\n${text}`.trim();
    },

    async gate({ sha }) {
      for (let poll = 0; poll <= polls; poll++) {
        if (poll > 0) await sleep(pollMs);
        try {
          const result = await status(sha);
          if (result === "OK") return "passed";
          if (result === "ERROR") return "failed";
        } catch (error) {
          if (!(error instanceof SonarError && error.temporary)) throw error;
        }
      }
      return "pending";
    },
  };
}
