import "server-only";
import { resolve } from "node:path";
import { z } from "zod";
import type { Crew, Provider } from "@/modules/accounts/contract";
import type { Agents } from "../../ports";
import { askJson } from "./answer";
import { AgentError } from "./errors";
import {
  fixerPrompt,
  retryPrompt,
  reviewerPrompt,
  scoutPrompt,
} from "./prompts";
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

const limits = {
  scout: { mode: "ask", requests: 30, seconds: 600 },
  fixer: { mode: "build", requests: 80, seconds: 1500 },
  reviewer: { mode: "ask", requests: 30, seconds: 600 },
} as const;

export function createAgents(options: {
  tirionHome: string;
  crew: Crew;
  testCommand: string;
  /** Base model per plan, when the provider profile sets none. */
  models?: Partial<Record<Provider, string>>;
  bin?: string;
}): Agents {
  const { crew, testCommand, models, bin = "tirion" } = options;
  // The child runs in the worktree, where a relative path would point elsewhere.
  const tirionHome = resolve(options.tirionHome);

  function setup(agent: keyof Crew, worktree: string, prompt: string) {
    const { mode, requests, seconds } = limits[agent];
    const model = models?.[crew[agent]];
    const args = [
      // Without it the run joins a background service that has another environment.
      "--in-process",
      ...["--mode", mode],
      ...["--build-provider-profile", crew[agent]],
      ...(model ? ["--build-base-model", model] : []),
      ...["--access", "workspace"],
      ...["--prompt-permission-mode", "fail-on-ask"],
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
      const run = setup("scout", worktree, scoutPrompt(file, issues, rules));
      const { value, ...result } = await askJson(run, scoutAnswer);
      return { ...result, text: value.brief, risk: value.risk };
    },

    async fix({ worktree, file, brief, lastError, session }) {
      const fresh = setup(
        "fixer",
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

    async review({ worktree, brief, diff }) {
      const run = setup("reviewer", worktree, reviewerPrompt(brief, diff));
      const { value, ...result } = await askJson(run, reviewerAnswer);
      return {
        ...result,
        text: value.reason,
        approved: value.verdict === "APPROVE",
      };
    },
  };
}
