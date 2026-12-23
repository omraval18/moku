import "server-only";
import { resolve } from "node:path";
import { z } from "zod";
import { refuseRequests } from "@/modules/accounts/server";
import type { SkillPack } from "@/modules/agents/server";
import type { Agents } from "../../ports";
import { askJson } from "./answer";
import { AgentError } from "./errors";
import {
  fixerPrompt,
  retryPrompt,
  reviewerPrompt,
  scoutPrompt,
  withPersona,
} from "./prompts";
import { installSkills } from "./skills";
import { runTirion } from "./tirion";

export { AgentError };

const scoutAnswer = z.strictObject({
  brief: z.string(),
  risk: z.enum(["low", "medium", "high"]),
});
const reviewerAnswer = z.strictObject({
  verdict: z.enum(["APPROVE", "REJECT"]),
  reason: z.string(),
});

/** One of the user's agents, set to a job of the night. */
export type Worker = {
  name: string;
  model: string | null;
  persona: string;
  packs: SkillPack[];
};
export type NightCrew = { scout: Worker; fixer: Worker; reviewers: Worker[] };

const limits = {
  scout: { mode: "ask", requests: 30, seconds: 600 },
  fixer: { mode: "build", requests: 80, seconds: 1500 },
  reviewer: { mode: "ask", requests: 30, seconds: 600 },
} as const;

export function createAgents(options: {
  tirionHome: string;
  crew: NightCrew;
  testCommand: string;
  bin?: string;
}): Agents {
  const { crew, testCommand, bin = "tirion" } = options;
  // The child runs in the worktree, where a relative path would point elsewhere.
  const tirionHome = resolve(options.tirionHome);

  function setup(
    job: keyof typeof limits,
    { model, persona }: Worker,
    worktree: string,
    task: string,
  ) {
    const { mode, requests, seconds } = limits[job];
    const prompt = withPersona(persona, task);
    const args = [
      // Without it the run joins a background service that has another environment.
      "--in-process",
      ...["--mode", mode],
      ...["--build-provider-profile", "chatgpt"],
      ...(model ? ["--build-base-model", model] : []),
      ...["--access", "workspace"],
      ...["--shell-sandbox", "required"],
      ...["--prompt-permission-mode", "fail-on-ask"],
      ...refuseRequests,
      "--allow-network=deny",
      "--no-subagents",
      // A saved memory would carry Fixer's account of its change to Reviewer.
      "--no-memory-auto-save",
      ...["--max-model-requests", String(requests)],
      ...["--timeout", String(seconds)],
      ...["--format", "result-json"],
      ...["--prompt", "-"],
    ];
    return { bin, tirionHome, worktree, args, prompt, timeoutSeconds: seconds };
  }

  return {
    async scout({ worktree, file, issues, rules }) {
      await installSkills(worktree, [crew.scout]);
      const run = setup(
        "scout",
        crew.scout,
        worktree,
        scoutPrompt(file, issues, rules),
      );
      const { value, ...result } = await askJson(run, scoutAnswer);
      return { ...result, text: value.brief, risk: value.risk };
    },

    async fix({ worktree, file, brief, lastError, session }) {
      await installSkills(worktree, [crew.fixer]);
      const fresh = setup(
        "fixer",
        crew.fixer,
        worktree,
        fixerPrompt({ file, brief, lastError, testCommand }),
      );
      let run = fresh;
      if (session && lastError) {
        run = {
          ...fresh,
          args: [...fresh.args, "--resume", session],
          prompt: retryPrompt(lastError, testCommand),
        };
      }
      try {
        const { structured: _, ...result } = await runTirion(run);
        return result;
      } catch (error) {
        // Exit 3 is an unknown session: start again instead of ending the night.
        const lost =
          run !== fresh &&
          error instanceof AgentError &&
          error.message.startsWith("tirion exit 3:");
        if (!lost) throw error;
        const { structured: _, ...result } = await runTirion(fresh);
        return result;
      }
    },

    /** Every reviewer must approve. */
    async review({ worktree, brief, diff }) {
      const task = reviewerPrompt(brief, diff);
      // They run side by side in one worktree, so it holds the skills of all.
      await installSkills(worktree, crew.reviewers);
      const runs = await Promise.all(
        crew.reviewers.map(async (worker) => {
          const run = setup("reviewer", worker, worktree, task);
          const { value, tokens } = await askJson(run, reviewerAnswer);
          return { ...value, tokens, name: worker.name };
        }),
      );
      const rejections = runs.filter(({ verdict }) => verdict === "REJECT");
      const told = rejections.length ? rejections : runs;
      return {
        text: told.map(({ name, reason }) => `${name}: ${reason}`).join("\n"),
        session: null,
        tokens: runs.reduce((total, run) => total + run.tokens, 0),
        approved: !rejections.length,
      };
    },
  };
}
