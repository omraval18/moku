import "server-only";
import type { AgentTag } from "@/modules/agents/contract";
import type { CrewMember } from "@/modules/agents/server";
import type { Report } from "../contract";
import { act, type Turn } from "./act";
import { type Handoff, handoffStart, parseHandoffs } from "./handoff";
import { handoffRules, reportsPrompt, subagentPrompt } from "./prompt";
import type { Said } from "./say";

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
  const { main, subagents, mentioned, messages } = turn;
  const speaker = speakerOf(main, mentioned);
  turn.onWorking({ agent: tagOf(speaker) });

  const question = messages.at(-1);
  let handoffs: Handoff[] = mentioned.map((agent) => ({
    agent,
    task: "Do your part of what the developer's last message asks.",
  }));
  if (mentioned.length < 2) {
    const helpers = speaker === main ? subagents : [];
    const rules = helpers.length ? handoffRules(helpers) : "";
    const reply = act(turn, speaker, messages, rules);
    handoffs = await answerOrHandoffs(turn, speaker, reply, helpers);
  }
  if (!handoffs.length || !question || turn.signal.aborted) return;

  const reports = await workAll(turn, handoffs);
  if (turn.signal.aborted) return;
  turn.onWorking({ agent: tagOf(main) });
  // It only sums up here, so a main agent that writes must not start again.
  const reply = act(
    turn,
    main,
    [...messages, reportsPrompt(reports)],
    "",
    true,
  );
  await answerOrHandoffs(turn, main, reply, []);
}

/** Passes an answer through, but holds back a JSON handoff and returns it. */
async function answerOrHandoffs(
  { onText, onStep, onWorking }: Turn,
  speaker: CrewMember,
  reply: AsyncIterable<Said>,
  helpers: CrewMember[],
): Promise<Handoff[]> {
  let held = "";
  const release = () => {
    if (held) onText(held);
    held = "";
  };
  for await (const said of reply) {
    if (said.type === "thought") {
      onWorking({ agent: tagOf(speaker), thought: said.heading });
    } else if (said.type === "step") {
      release();
      onStep(said.id, said.step);
    } else {
      held += said.delta;
      const cut = helpers.length ? handoffStart(held) : held.length;
      if (cut) onText(held.slice(0, cut));
      held = held.slice(cut);
    }
  }
  const handoffs = parseHandoffs(held, helpers);
  if (!handoffs.length) release();
  return handoffs;
}

/** Writers go first and one by one, so the others look at finished work. */
async function workAll(turn: Turn, handoffs: Handoff[]): Promise<Report[]> {
  const jobs = handoffs.map((handoff, index) => {
    const id = String(index);
    const report: Report = {
      agent: tagOf(handoff.agent),
      task: handoff.task,
      state: "working",
      text: "",
    };
    turn.onReport(id, report);
    return { id, report, ...handoff };
  });
  type Job = (typeof jobs)[number];
  const isWriter = ({ agent }: Job) => turn.place.canWrite(agent);
  for (const job of jobs.filter(isWriter)) {
    if (!turn.signal.aborted) await work(turn, job);
  }
  await Promise.all(
    jobs.filter((job) => !isWriter(job)).map((job) => work(turn, job)),
  );
  return jobs.map(({ report }) => report);
}

/** One subagent's failure must not lose the others' work. */
async function work(
  turn: Turn,
  { id, agent, task, report }: Handoff & { id: string; report: Report },
) {
  const messages = [...turn.messages, subagentPrompt(task)];
  turn.onWorking({ agent: tagOf(agent) });
  /** Remarks between steps are not the report, unless nothing else comes. */
  let remark = "";
  try {
    for await (const said of act(turn, agent, messages)) {
      if (said.type === "text") report.text += said.delta;
      if (said.type === "thought") {
        turn.onWorking({ agent: tagOf(agent), thought: said.heading });
      }
      if (said.type === "step") {
        remark = report.text.trim() || remark;
        report.text = "";
        turn.onStep(`${id}-${said.id}`, { ...said.step, reportId: id });
      }
    }
    report.text = report.text.trim() || remark;
    report.state = report.text ? "done" : "failed";
  } catch (error) {
    if (!turn.signal.aborted) console.error(error);
    report.state = "failed";
  }
  turn.onReport(id, report);
}
