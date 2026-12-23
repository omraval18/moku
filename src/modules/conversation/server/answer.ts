import "server-only";
import type { CrewMember } from "@/modules/agents/server";
import { type Actions, actionsStart, readActions } from "./actions";
import type { Said } from "./say";
import type { Scribe } from "./scribe";
import { tagOf } from "./tag";

/** Passes the main agent's words through and holds back its JSON. */
export async function answer(
  scribe: Scribe,
  speaker: CrewMember,
  reply: AsyncIterable<Exclude<Said, { type: "unfinished" }>>,
) {
  const actions: Actions = { handoffs: [], followUps: [], stop: [] };
  let held = "";
  let hasWords = false;
  let isBroken = false;
  const say = (text: string) => {
    hasWords ||= Boolean(text.trim());
    scribe.onText(text);
  };
  const flush = () => {
    const read = readActions(held);
    held = "";
    if (read.text.trim()) say(read.text);
    isBroken ||= read.isBroken;
    actions.handoffs.push(...read.actions.handoffs);
    actions.followUps.push(...read.actions.followUps);
    actions.stop.push(...read.actions.stop);
  };
  for await (const said of reply) {
    if (said.type === "thought") {
      scribe.onWorking({ agent: tagOf(speaker), thought: said.heading });
    } else if (said.type === "step") {
      flush();
      scribe.onStep(said.id, said.step);
    } else {
      held += said.delta;
      const cut = actionsStart(held);
      if (cut) say(held.slice(0, cut));
      held = held.slice(cut);
    }
  }
  flush();
  return { actions, isBroken, hasWords, say };
}
