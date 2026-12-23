import "server-only";
import path from "node:path";
import { copyPushed, pushedWork } from "@/modules/code/server";
import type { Project } from "@/modules/projects/contract";
import { ensureProject } from "./project";
import { withFolder } from "./scan";
import { lastScan, scanFolder } from "./scans";

/** What SonarQube says about the pull request of a conversation. */
export const scanPull = (project: Project, taskId: string) =>
  lastScan(async () => {
    const work = await pushedWork(taskId);
    if (!work) return null;
    const { commit, branch, base, number } = work;
    return {
      id: taskId,
      name: `${project.repo}#${number}`,
      commit,
      async scan(connection) {
        const key = await ensureProject(connection, project.repo, base);
        const result = await withFolder(async (root) => {
          const folder = path.join(root, "code");
          await copyPushed(taskId, folder);
          const pullRequest = { number, branch, base };
          return scanFolder({ connection, project: key, folder, pullRequest });
        });
        return { commit, result };
      },
    };
  });
