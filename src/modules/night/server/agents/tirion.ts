import {
  CommandSubagentRunner,
  createShellSubagentProfile,
  LocalSandbox,
} from "@future-agi/omega-core";
import { z } from "zod";
import { type AgentRun, ProviderLost } from "../../ports";
import { AgentError } from "./errors";

const resultSchema = z.object({
  session_id: z.string().optional(),
  outcome: z.object({ status: z.string() }),
  exit_classification: z.string().optional(),
  final_text: z.string().optional(),
  structured_output: z.unknown().optional(),
  model_steps: z.number().optional(),
  error: z.unknown().optional(),
  usage: z
    .object({
      // `turn`, not `session`: a resumed session's total repeats earlier tries.
      turn: z
        .object({
          input_tokens: z.number().nullish(),
          output_tokens: z.number().nullish(),
        })
        .optional(),
    })
    .optional(),
});

export type Run = {
  bin: string;
  tirionHome: string;
  worktree: string;
  args: string[];
  prompt: string;
  timeoutSeconds: number;
};

/** The whole environment besides the PATH, HOME and temp folder the sandbox adds. */
function childEnv(tirionHome: string) {
  const env: Record<string, string> = { TIRION_HOME: tirionHome };
  // The Claude plan signs in through Claude Code, which needs these to find it.
  for (const key of ["USER", "LOGNAME", "CLAUDE_CONFIG_DIR"]) {
    const value = process.env[key];
    if (value) env[key] = value;
  }
  return env;
}

const providerGone =
  /rate.?limit|usage limit|quota|too many requests|\b(401|429|529)\b|overloaded|sign.?in|log.?in|unauthori[sz]ed/i;

/** Tirion's own error lines. The rest of stderr quotes file names and commands. */
const errorLines = (stderr: string) =>
  stderr
    .split("\n")
    .filter((line) => /^(x |error:|cause:)/i.test(line.trim()))
    .join("\n");

function parse(stdout: string) {
  try {
    return resultSchema.safeParse(JSON.parse(stdout)).data;
  } catch {
    return undefined;
  }
}

export async function runTirion(
  run: Run,
): Promise<AgentRun & { structured: unknown }> {
  const result = await new CommandSubagentRunner().run({
    profile: createShellSubagentProfile({
      command: run.bin,
      args: run.args,
      env: childEnv(run.tirionHome),
    }),
    task: run.prompt,
    sandbox: new LocalSandbox({
      mode: "local",
      root: run.worktree,
      tempDirectory: "shared",
    }),
    // Later than Tirion's own --timeout, so Tirion can end and report first.
    timeoutMs: (run.timeoutSeconds + 60) * 1000,
  });
  const { exitCode, stderr } = result;
  const json = parse(result.stdout);
  const error =
    typeof json?.error === "string" ? json.error : stderr.trim().slice(-2000);
  const why = `tirion exit ${exitCode}: ${error}`;
  const cause = typeof json?.error === "string" ? error : errorLines(stderr);

  if (result.timedOut || exitCode === 143) throw new AgentError("retry", why);
  if (result.cancelled || exitCode === 130) throw new AgentError("wait", why);
  if (exitCode === 75 || json?.exit_classification === "connection_lost") {
    throw new ProviderLost(why);
  }
  if (exitCode === 2 || exitCode === 3) throw new AgentError("stop", why);
  if (!json) throw new AgentError("stop", why);
  if (exitCode !== 0 || json.outcome.status !== "completed") {
    if (error.includes("--output-schema is not supported")) {
      throw new AgentError("stop", why);
    }
    // No model step at all means no sign-in, no profile or no connection.
    if (json.model_steps === 0 || providerGone.test(cause)) {
      throw new ProviderLost(why);
    }
    throw new AgentError("retry", why);
  }
  const turn = json.usage?.turn;
  return {
    text: json.final_text ?? "",
    session: json.session_id ?? null,
    tokens: (turn?.input_tokens ?? 0) + (turn?.output_tokens ?? 0),
    structured: json.structured_output,
  };
}
