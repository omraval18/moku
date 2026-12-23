import "server-only";
import type { Project } from "@/modules/projects/contract";
import type { ProjectCode } from "../contract";
import { type Snapshot, takeSnapshot } from "./snapshot";

type GitError = Error & { stderr?: string; killed?: boolean };
type Entry = {
  snapshot?: Snapshot;
  failure?: string;
  checkedAt: number;
  running?: Promise<void>;
};

// Dev reloads re-evaluate this module and must not download again.
const shared = globalThis as { mokuCode?: Map<string, Entry> };
shared.mokuCode ??= new Map();
const entries = shared.mokuCode;

const freshMs = 60_000;
/** The first download may take a while, a newer commit need not hold up a reply. */
const firstWaitMs = 90_000;
const newerWaitMs = 4_000;

/** Looks for a newer commit, once at a time per project. */
export function refreshCode(project: Project): Promise<void> {
  const entry = entries.get(project.id) ?? { checkedAt: 0 };
  entries.set(project.id, entry);
  entry.running ??= takeSnapshot(project)
    .then(
      (snapshot) => {
        entry.snapshot = snapshot;
        entry.failure = undefined;
      },
      (error) => {
        console.error(`No code of ${project.repo}:`, summaryOf(error));
        entry.failure = isOffline(error)
          ? "GitHub did not answer. Try again in a moment."
          : `Moku can't open ${project.repo}. Check the name. If the repo is private, connect GitHub in Settings and give Moku access to it.`;
      },
    )
    .finally(() => {
      entry.checkedAt = Date.now();
      entry.running = undefined;
    });
  return entry.running;
}

function refreshWhenOld(project: Project) {
  const entry = entries.get(project.id);
  if (entry?.running) return entry.running;
  if (entry && Date.now() - entry.checkedAt < freshMs) return;
  return refreshCode(project);
}

/** For the screen: answers at once, and starts the download when needed. */
export function codeState(project: Project): ProjectCode {
  void refreshWhenOld(project);
  const { snapshot, failure } = entries.get(project.id) ?? {};
  if (snapshot) {
    const { folder: _, ...code } = snapshot;
    return code;
  }
  return failure ? { state: "failed", reason: failure } : { state: "loading" };
}

/** For an agent: the newest files that can be had without a long wait. */
export async function codeFor(project: Project): Promise<Snapshot | null> {
  const running = refreshWhenOld(project);
  const known = entries.get(project.id);
  const waitMs = known?.snapshot ? newerWaitMs : firstWaitMs;
  if (running) {
    let timer: NodeJS.Timeout | undefined;
    const late = new Promise<void>((resolve) => {
      timer = setTimeout(resolve, waitMs);
    });
    await Promise.race([running, late]);
    clearTimeout(timer);
  }
  return entries.get(project.id)?.snapshot ?? null;
}

/** A repo that is gone or private gives another answer. */
const isOffline = ({ killed, stderr = "" }: GitError) =>
  killed || /resolve host|connect to|timed out|SSL|HTTP 5/i.test(stderr);

/** Git's own words, without the command, which only repeats the address. */
const summaryOf = (error: GitError) =>
  (error.stderr || error.message).trim().slice(0, 300);
