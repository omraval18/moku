import "server-only";
import path from "node:path";
import type { Provider } from "@/modules/accounts/contract";
import {
  grokEnv,
  grokHome,
  grokSandbox,
  tirionEnv,
} from "@/modules/accounts/server";
import { type SkillPack, skillsFolder } from "@/modules/agents/server";

type Order = {
  model: string;
  /** Files with the agent's instructions and the message. */
  folder: string;
  instructions: string;
  packs: SkillPack[];
  /** Whether it stands in a project's code. */
  hasCode: boolean;
};
type Run = {
  command: string;
  args: string[];
  env: NodeJS.ProcessEnv;
  instructions: string;
};
export type RunEvent =
  | { type: "text"; text: string }
  | { type: "usage"; input: number; output: number };

const seconds = 300;
const maxSteps = 40;

export const files = (folder: string) => ({
  instructions: path.join(folder, "instructions.txt"),
  prompt: path.join(folder, "prompt.txt"),
});

/** An agent may look at files. It never writes, runs a command or goes online. */
function tirion(order: Order): Run {
  const reading = ["read_slice", "grep", "glob", "list_dir", "tree_view"];
  const tools = [
    ...(order.hasCode ? reading : []),
    ...(order.packs.length ? ["load_skill", "read_slice"] : []),
  ];
  const args = [
    "--in-process",
    "--ephemeral",
    ...["--mode", "ask"],
    ...["--build-provider-profile", "chatgpt"],
    ...["--build-base-model", order.model],
    ...["--access", "workspace"],
    // A file outside the project would need a yes that nobody can give.
    ...["--prompt-permission-mode", "fail-on-ask"],
    "--allow-network=deny",
    "--no-subagents",
    "--no-memory-auto-save",
    ...["--max-model-requests", String(maxSteps)],
    ...["--timeout", String(seconds)],
    ...["--instructions-file", files(order.folder).instructions],
    ...["--format", "jsonl"],
    ...["--prompt", `@${files(order.folder).prompt}`],
    ...(tools.length
      ? [...new Set(tools)].flatMap((name) => ["--allow-tool", name])
      : ["--deny-tool", "*"]),
  ];
  const { instructions } = order;
  return { command: "tirion", args, env: tirionEnv(), instructions };
}

function grok(order: Order): Run {
  const canRead = order.hasCode || order.packs.length > 0;
  const args = [
    ...["--prompt-file", files(order.folder).prompt],
    ...["--system-prompt-file", files(order.folder).instructions],
    ...["--model", order.model],
    ...["--output-format", "streaming-json"],
    ...["--sandbox", grokSandbox],
    // The sandbox lets Grok open its own sign-in. The agent may not.
    ...["--deny", `Read(${grokHome()}/**)`],
    ...["--permission-mode", "dontAsk"],
    // Naming one tool leaves out all the others.
    ...["--tools", canRead ? "read_file,grep,list_dir" : "list_dir"],
    ...["--deny", "MCPTool"],
    "--disable-web-search",
    "--no-subagents",
    "--no-memory",
    "--no-auto-update",
    ...["--max-turns", String(maxSteps)],
  ];
  const skills = order.packs.map(
    ({ folder, description }) =>
      `- ${skillsFolder}/${folder}/SKILL.md: ${description}`,
  );
  const instructions = skills.length
    ? `${order.instructions}\n\n# Your skills\nRead the file when it fits the task.\n${skills.join("\n")}`
    : order.instructions;
  return { command: "grok", args, env: grokEnv(), instructions };
}

export const runFor = (provider: Provider, order: Order) =>
  provider === "cursor" ? grok(order) : tirion(order);

/** One line of either program's output, when it matters here. */
export function readEvent(line: string): RunEvent | undefined {
  const event = JSON.parse(line);
  switch (event.type) {
    case "text":
    case "text_delta":
      return { type: "text", text: event.data };
    case "completed":
    case "end": {
      const usage = event.type === "end" ? event.usage : event.data?.cost;
      if (!usage) return;
      const { input_tokens: input = 0, output_tokens: output = 0 } = usage;
      return { type: "usage", input, output };
    }
    case "error":
      throw new Error(event.message ?? "The agent program failed");
  }
}
