import "server-only";
import { type ChildProcess, spawn } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { addPacks } from "@/modules/agents/server";
import type { ChatModel } from "../contract";
import { type AgentEvent, readEvent } from "./agent-events";
import { files, runFor } from "./agent-run";
import type { Desk } from "./plan-model";
import { toPrompt } from "./transcript";

// Dev reloads re-evaluate this module and must not listen twice.
const shared = globalThis as { mokuAgents?: Set<ChildProcess> };
if (!shared.mokuAgents) {
  const all = new Set<ChildProcess>();
  shared.mokuAgents = all;
  // Without Moku nobody would read what they say or stop them.
  process.on("exit", () => {
    for (const child of all) child.kill();
  });
}
const agents = shared.mokuAgents;

/** Starts the plan's agent program and passes on what it tells. */
export async function* runAgent(
  { provider, id }: ChatModel,
  { packs, code, canWrite = false }: Desk,
  prompt: Parameters<typeof toPrompt>[0],
  signal?: AbortSignal,
): AsyncGenerator<AgentEvent> {
  const { instructions, text } = toPrompt(prompt);
  const folder = await mkdtemp(path.join(tmpdir(), "moku-chat-"));
  let child: ChildProcess | undefined;
  try {
    // Without code, a folder of its own: no repo and no instructions in reach.
    const cwd = code ?? path.join(folder, "empty");
    await mkdir(cwd, { recursive: true });
    await addPacks(cwd, packs);
    const run = runFor(provider, {
      model: id,
      folder,
      instructions,
      packs,
      hasCode: Boolean(code),
      canWrite: canWrite && Boolean(code),
    });
    await writeFile(files(folder).instructions, run.instructions);
    await writeFile(files(folder).prompt, text);
    const running = spawn(run.command, run.args, {
      cwd,
      env: run.env,
      signal,
      stdio: ["ignore", "pipe", "pipe"],
    });
    child = running;
    agents.add(running);
    let stderr = "";
    running.stderr.on("data", (chunk) => {
      stderr = (stderr + chunk).slice(-2_000);
    });
    const ended = new Promise<number | null>((resolve, reject) => {
      running.on("error", reject);
      running.on("close", resolve);
    });
    // Awaited below. Until then a failure must not count as unhandled.
    ended.catch(() => {});

    let hasWorked = false;
    let hasAnswer = false;
    let gaveUp: AgentEvent | undefined;
    for await (const line of createInterface({ input: running.stdout })) {
      if (!line.trim()) continue;
      const event = readEvent(line);
      if (!event) continue;
      if (event.type === "call") hasWorked = true;
      if (event.type === "text") hasAnswer ||= Boolean(event.text.trim());
      // A step after the text means that the text was only a remark.
      if (event.type === "call") hasAnswer = false;
      if (event.type === "unfinished") gaveUp = event;
      else yield event;
    }
    const exit = await ended;
    // It also exits with an error when it answered but a check still fails.
    if (exit === 0 || hasAnswer) return;
    if (!hasWorked) {
      throw new Error(`${run.command} exit ${exit}: ${stderr.trim()}`);
    }
    yield gaveUp ?? { type: "unfinished", reason: stderr.trim() };
  } finally {
    child?.kill();
    if (child) agents.delete(child);
    await rm(folder, { recursive: true, force: true });
  }
}
