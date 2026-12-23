import "server-only";
import { createUIMessageStream } from "ai";
import { loadCrew } from "@/modules/agents/server";
import { getProject } from "@/modules/projects/server";
import { getTask } from "@/modules/tasks/server";
import { AppError, newId } from "@/shared/server";
import type { MokuMessage } from "../contract";
import { contextFor } from "./context";
import { runTurn, speakerOf, tagOf } from "./crew-chat";
import { mentionedIn } from "./handoff";
import { saveDraft, saveReply, saveUserMessage } from "./history";
import type { SendMessage } from "./message-schema";
import { tellSender } from "./news";
import { textOf } from "./preview";
import { startReply } from "./replies";
import { modelFor } from "./say";
import { finished, scribeFor } from "./scribe";
import { workplaceFor } from "./workplace";

/**
 * Stores the message and streams the crew's reply, which is written to its end
 * even when nobody reads it. `stopReply` ends it early and keeps the text.
 */
export const sendMessage = (
  taskId: string,
  input: SendMessage,
  userId: string,
) =>
  startReply(taskId, input.message.id, (signal) =>
    writeReply(taskId, input, userId, signal),
  );

async function writeReply(
  taskId: string,
  { message: incoming, model }: SendMessage,
  userId: string,
  signal: AbortSignal,
) {
  const task = await getTask(taskId);
  const project = await getProject(task.projectId);
  const { main, subagents } = await loadCrew(project.id);
  const question = { ...incoming, metadata: createdNow() };
  const mentioned = mentionedIn(textOf(question), [main, ...subagents]);
  const speaker = speakerOf(main, mentioned);
  // Without a model nothing is stored.
  const speakerModel = await modelFor(speaker, model);
  const history = await saveUserMessage(taskId, question);
  let failure: string | undefined;
  let drafts: NodeJS.Timeout | undefined;
  const messageId = newId();

  return createUIMessageStream<MokuMessage>({
    originalMessages: history,
    generateId: newId,
    execute: async ({ writer }) => {
      const messageMetadata = { ...createdNow(), agent: tagOf(speaker) };
      writer.write({ type: "start", messageId, messageMetadata });
      const [messages, place] = await Promise.all([
        contextFor(taskId, history, speakerModel, signal),
        workplaceFor(project, task, [main, ...subagents], model),
      ]);
      const scribe = scribeFor(writer);
      drafts = setInterval(() => {
        const parts = scribe.news();
        if (!parts) return;
        const draft: MokuMessage = {
          id: messageId,
          role: "assistant",
          metadata: messageMetadata,
          parts,
        };
        saveDraft(taskId, incoming.id, finished(draft)).catch(console.error);
      }, draftMs);
      await runTurn({
        main,
        subagents,
        mentioned,
        place,
        messages,
        model,
        signal,
        ...scribe,
      });
      scribe.end();
      writer.write({ type: "finish" });
    },
    onError(error) {
      console.error(error);
      failure =
        error instanceof AppError
          ? error.message
          : "Moku could not get an answer from the model. Try again.";
      return failure;
    },
    onEnd: async ({ responseMessage }) => {
      clearInterval(drafts);
      const reply = finished(responseMessage);
      // Whoever stopped the reply was looking at it, so it is not news.
      const isNews = !signal.aborted;
      const hasWork =
        Boolean(textOf(reply).trim()) ||
        reply.parts.some(({ type }) => type === "data-step");
      if (hasWork) await saveReply(taskId, incoming.id, reply, isNews);
      if (!isNews || !(hasWork || failure)) return;
      const agent = tagOf(speaker);
      await tellSender(userId, { task, project, agent, reply, failure });
    },
  });
}

/** A long run must not be lost when Moku restarts. */
const draftMs = 5_000;

const createdNow = () => ({ createdAt: new Date().toISOString() });
