import "server-only";
import path from "node:path";
import type { Provider } from "@/modules/accounts/contract";
import {
  grokEnv,
  grokHome,
  grokSandbox,
  refuseRequests,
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
  /** Whether it may change that code and run commands. */
  canWrite: boolean;
};
type Run = {
  command: string;
  args: string[];
  env: NodeJS.ProcessEnv;
  instructions: string;
};

/** A big change with its tests can take a long time. An answer should not. */
const limits = {
  write: { seconds: 2 * 60 * 60, requests: 400 },
  read: { seconds: 20 * 60, requests: 80 },
};

export const files = (folder: string) => ({
  instructions: path.join(folder, "instructions.txt"),
  prompt: path.join(folder, "prompt.txt"),
});

const readingTools = ["read_slice", "grep", "glob", "list_dir", "tree_view"];

/** A writer has Tirion's own tools, in a sandbox that ends at the project. */
function tirion(order: Order): Run {
  const { seconds, requests } = order.canWrite ? limits.write : limits.read;
  const tools = [
    ...(order.hasCode ? readingTools : []),
    ...(order.packs.length ? ["load_skill", "read_slice"] : []),
  ];
  const onlyReading = tools.length
    ? [...new Set(tools)].flatMap((name) => ["--allow-tool", name])
    : ["--deny-tool", "*"];
  const args = [
    "--in-process",
    "--ephemeral",
    ...["--mode", "build"],
    ...["--build-provider-profile", "chatgpt"],
    ...["--build-base-model", order.model],
    ...["--access", "workspace"],
    ...["--shell-sandbox", "required"],
    ...["--prompt-permission-mode", "fail-on-ask"],
    ...refuseRequests,
    "--allow-network=deny",
    "--no-subagents",
    "--no-memory-auto-save",
    ...["--max-model-requests", String(requests)],
    ...["--timeout", String(seconds)],
    // Keeps what Tirion itself tells a coding agent about its tools.
    ...(order.canWrite
      ? ["--extra-instructions", order.instructions]
      : ["--instructions-file", files(order.folder).instructions]),
    ...["--format", "jsonl"],
    ...["--prompt", `@${files(order.folder).prompt}`],
    ...(order.canWrite ? [] : onlyReading),
  ];
  const { instructions } = order;
  return { command: "tirion", args, env: tirionEnv(), instructions };
}

/** For testing, so it only ever reads. */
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
    ...["--max-turns", String(limits.read.requests)],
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
