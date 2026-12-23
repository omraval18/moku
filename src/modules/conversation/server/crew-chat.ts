import "server-only";
import { type ModelMessage, smoothStream, streamText } from "ai";
import { nightProvider } from "@/modules/accounts/contract";
import type { AgentTag } from "@/modules/agents/contract";
import type { CrewMember } from "@/modules/agents/server";
import type { ChatModel, Report } from "../contract";
import { type Handoff, parseHandoffs } from "./handoff";
import { chatModel } from "./model";
import { handoffRules, reportsPrompt, subagentPrompt } from "./prompt";

type Turn = {
  main: CrewMember;
  subagents: CrewMember[];
  /** Agents the user named with `@`. */
  mentioned: CrewMember[];
  facts: string;
  /** The folder with the project's code. */
  code?: string;
  messages: ModelMessage[];
  model?: ChatModel;
  signal: AbortSignal;
  onText: (delta: string) => void;
  onWorking: (agent: AgentTag) => void;
  onReport: (id: string, report: Report) => void;
};

export const tagOf = ({ id, name, avatar }: AgentTag): AgentTag => ({
  id,
  name,
  avatar,
});

/** One named agent answers by itself. Otherwise the main agent does. */
export const speakerOf = (main: CrewMember, mentioned: CrewMember[]) =>
  mentioned.length === 1 ? mentioned[0] : main;

/** Answers with the speaker, who may first hand work to the subagents. */
export async function runTurn(turn: Turn) {
  const { main, subagents, mentioned, facts, messages } = turn;
  const speaker = speakerOf(main, mentioned);
  turn.onWorking(tagOf(speaker));
  const persona = `${speaker.persona}\n\n${facts}`;

  const question = messages.at(-1);
  let handoffs: Handoff[] = mentioned.map((agent) => ({
    agent,
    task: "Answer the developer's last message from your point of view.",
  }));
  if (mentioned.length < 2) {
    const helpers = speaker === main ? subagents : [];
    const instructions = helpers.length
      ? `${persona}\n\n${handoffRules(helpers)}`
      : persona;
    const reply = say(turn, speaker, instructions, messages);
    handoffs = await answerOrHandoffs(reply, helpers, turn.onText);
  }
  if (!handoffs.length || !question || turn.signal.aborted) return;

  const reports = await Promise.all(
    handoffs.map((handoff, index) => work(turn, handoff, String(index))),
  );
  if (turn.signal.aborted) return;
  turn.onWorking(tagOf(main));
  const summary = [...messages, reportsPrompt(reports)];
  const mainPersona = `${main.persona}\n\n${facts}`;
  for await (const delta of say(turn, main, mainPersona, summary)) {
    turn.onText(delta);
  }
}

/** Passes an answer through, or holds back a JSON handoff and returns it. */
async function answerOrHandoffs(
  reply: AsyncIterable<string>,
  helpers: CrewMember[],
  onText: (delta: string) => void,
): Promise<Handoff[]> {
  let held = "";
  let isAnswer = !helpers.length;
  for await (const delta of reply) {
    if (isAnswer) {
      onText(delta);
      continue;
    }
    held += delta;
    const start = held.trimStart();
    if (start && !/^(\{|`{1,3}(j|$))/.test(start)) {
      isAnswer = true;
      onText(held);
    }
  }
  if (isAnswer) return [];
  const handoffs = parseHandoffs(held, helpers);
  if (!handoffs.length && held) onText(held);
  return handoffs;
}

/** One subagent's failure must not lose the others' work. */
async function work(turn: Turn, { agent, task }: Handoff, id: string) {
  const report: Report = {
    agent: tagOf(agent),
    task,
    state: "working",
    text: "",
  };
  turn.onReport(id, report);
  try {
    const instructions = `${agent.persona}\n\n${turn.facts}`;
    const messages = [...turn.messages, subagentPrompt(task)];
    for await (const delta of say(turn, agent, instructions, messages)) {
      report.text += delta;
    }
    report.state = report.text ? "done" : "failed";
  } catch (error) {
    console.error(error);
    report.state = "failed";
  }
  turn.onReport(id, report);
  return report;
}

/** The agent's own model wins over the one picked in the chat. */
export const modelFor = (agent: CrewMember, model?: ChatModel, code?: string) =>
  chatModel(
    agent.model ? { provider: nightProvider, id: agent.model } : model,
    { packs: agent.packs, code },
  );

async function* say(
  { model, signal, code }: Turn,
  agent: CrewMember,
  instructions: string,
  messages: ModelMessage[],
) {
  const { stream } = streamText({
    model: await modelFor(agent, model, code),
    instructions,
    messages,
    abortSignal: signal,
    // ChatGPT sends its text in bursts. This spreads the words out.
    experimental_transform: smoothStream(),
    // Thrown below instead, where the caller can handle it.
    onError: () => {},
  });
  for await (const part of stream) {
    if (part.type === "text-delta") yield part.text;
    if (part.type === "error") throw part.error;
  }
}
