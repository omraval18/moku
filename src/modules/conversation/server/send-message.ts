import "server-only";
import { createUIMessageStream } from "ai";
import { loadCrew } from "@/modules/agents/server";
import { codeFor, codeState } from "@/modules/code/server";
import { getProject } from "@/modules/projects/server";
import { getTask } from "@/modules/tasks/server";
import { AppError, newId } from "@/shared/server";
import type { MokuMessage } from "../contract";
import { contextFor } from "./context";
import { modelFor, runTurn, speakerOf, tagOf } from "./crew-chat";
import { mentionedIn } from "./handoff";
import { saveReply, saveUserMessage } from "./history";
import type { SendMessage } from "./message-schema";
import { tellSender } from "./news";
import { textOf } from "./preview";
import { factsPrompt } from "./prompt";
import { startReply } from "./replies";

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

  return createUIMessageStream<MokuMessage>({
    originalMessages: history,
    generateId: newId,
    execute: async ({ writer }) => {
      const messageMetadata = { ...createdNow(), agent: tagOf(speaker) };
      writer.write({ type: "start", messageMetadata });
      const [messages, code] = await Promise.all([
        contextFor(taskId, history, speakerModel, signal),
        codeFor(project),
      ]);
      const id = "answer";
      let hasText = false;
      await runTurn({
        main,
        subagents,
        mentioned,
        messages,
        model,
        signal,
        facts: factsPrompt(project, task, codeState(project)),
        code: code?.folder,
        onText(delta) {
          if (!hasText) writer.write({ type: "text-start", id });
          hasText = true;
          writer.write({ type: "text-delta", id, delta });
        },
        onWorking: (data) =>
          writer.write({ type: "data-working", data, transient: true }),
        onReport: (reportId, data) =>
          writer.write({
            type: "data-report",
            id: reportId,
            data: { ...data },
          }),
      });
      if (hasText) writer.write({ type: "text-end", id });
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
      const reply = finished(responseMessage);
      // Whoever stopped the reply was looking at it, so it is not news.
      const isNews = !signal.aborted;
      const hasText = Boolean(textOf(reply).trim());
      if (hasText) await saveReply(taskId, incoming.id, reply, isNews);
      if (!isNews || !(hasText || failure)) return;
      const agent = tagOf(speaker);
      await tellSender(userId, { task, project, agent, reply, failure });
    },
  });
}

const createdNow = () => ({ createdAt: new Date().toISOString() });

/** A stopped reply is still marked as streaming. Once stored, it no longer is. */
const finished = (reply: MokuMessage): MokuMessage => ({
  ...reply,
  parts: reply.parts.map((part) =>
    part.type === "text" ? { ...part, state: "done" } : part,
  ),
});
