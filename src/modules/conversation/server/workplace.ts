import "server-only";
import type { CrewMember } from "@/modules/agents/server";
import type { FileChange } from "@/modules/code/contract";
import {
  changesOf,
  codeFor,
  codeState,
  commitWork,
  openWorkspace,
  preparePackages,
  workspaceFolder,
} from "@/modules/code/server";
import type { Project } from "@/modules/projects/contract";
import type { Task } from "@/modules/tasks/contract";
import type { ChatModel } from "../contract";
import { planOf } from "./model";
import { factsPrompt } from "./prompt";
import { scanFacts } from "./scan-facts";
import { threadFacts } from "./thread-facts";

const maxPatches = 30_000;
const withoutPatch = ({ path, added, removed }: FileChange) => ({
  path,
  added,
  removed,
});

/** Diffs until there is enough of them. The rest only by name. */
function shortened(files: FileChange[]) {
  let left = maxPatches;
  return files.map((file) => {
    left -= file.patch.length;
    return left < 0 ? withoutPatch(file) : file;
  });
}

export type Workplace = Awaited<ReturnType<typeof workplaceFor>>;

/**
 * Where a turn's agents work: the project's code as it is on GitHub, or the
 * conversation's own copy as soon as an agent that may write takes part.
 */
export async function workplaceFor(
  project: Project,
  task: Task,
  crew: CrewMember[],
  model?: ChatModel,
) {
  const [own, code, plan] = await Promise.all([
    workspaceFolder(task.id),
    codeFor(project),
    planOf(model),
  ]);
  let folder = own ?? code?.folder;
  const implementers = crew.filter(({ role }) => role === "implementer");
  const writers = (implementers.length ? implementers : crew).filter(
    // The Cursor plan is for testing and only reads.
    (agent) => agent.model || plan !== "cursor",
  );
  const canWrite = (agent: CrewMember) =>
    writers.some(({ id }) => id === agent.id);

  return {
    folder: () => folder,
    canWrite,
    /** Gets the copy ready. Without the project's code nobody can write. */
    async openFor(agent: CrewMember) {
      if (!canWrite(agent)) return false;
      const opened = await openWorkspace(project, task);
      if (!opened) return false;
      folder = opened;
      return true;
    },
    /** Nothing when the packages are there, or when the repo has none. */
    packages: () => preparePackages(task.id),
    async facts(agent: CrewMember, isWriter: boolean) {
      const [{ files, pull, isReview }, threads, sonarQube] = await Promise.all(
        [changesOf(task.id), threadFacts(task.id), scanFacts(project, task.id)],
      );
      return factsPrompt({
        project,
        task,
        code: codeState(project),
        // Whoever writes sees the files. The others need to know what changed.
        changes: isWriter ? files.map(withoutPatch) : shortened(files),
        pull: pull && { ...pull, isReview },
        threads,
        sonarQube,
        isWriter,
        writers: writers.map(({ id, name }) =>
          id === agent.id ? "You yourself" : name,
        ),
      });
    },
    save: () => commitWork(task.id),
  };
}
