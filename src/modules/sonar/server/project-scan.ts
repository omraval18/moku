import "server-only";
import { cp } from "node:fs/promises";
import path from "node:path";
import { codeFor, codeState } from "@/modules/code/server";
import type { Project } from "@/modules/projects/contract";
import { ensureProject } from "./project";
import { withFolder } from "./scan";
import { forgetScan, lastScan, scanFolder } from "./scans";

/** What SonarQube says about the newest commit of a project. */
export const scanState = (project: Project) =>
  lastScan(() => {
    const code = codeState(project);
    if (code.state !== "ready") return null;
    return {
      id: project.id,
      name: project.repo,
      commit: code.commit,
      async scan(connection) {
        const code = await codeFor(project);
        if (!code) throw new Error("The code is gone. Get it again.");
        const key = await ensureProject(connection, project.repo, code.branch);
        const result = await withFolder(async (base) => {
          // Agents read the original, which must stay as it is.
          const folder = path.join(base, "code");
          await cp(code.folder, folder, { recursive: true });
          return scanFolder({ connection, project: key, folder });
        });
        return { commit: code.commit, result };
      },
    };
  });

export async function scanAgain(project: Project) {
  await forgetScan(project.id);
  return scanState(project);
}
