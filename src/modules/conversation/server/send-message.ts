import "server-only";
import {
  consumeStream,
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
} from "ai";
import { loadCrew } from "@/modules/agents/server";
import { getProject } from "@/modules/projects/server";
import { getTask } from "@/modules/tasks/server";
import { AppError, newId } from "@/shared/server";
import type { MokuMessage } from "../contract";
import { modelFor, runTurn, speakerOf, tagOf } from "./crew-chat";
import { mentionedIn } from "./handoff";
import { saveReply, saveUserMessage } from "./history";
import type { SendMessage } from "./message-schema";
import { textOf } from "./preview";
import { factsPrompt } from "./prompt";

/**
 * Stores the message and streams the crew's reply. Aborting `signal` stops the
 * agents; whatever they wrote until then is kept.
 */
export async function sendMessage(
  taskId: string,
  { message: incoming, model }: SendMessage,
  signal: AbortSignal,
): Promise<Response> {
  const task = await getTask(taskId);
  const project = await getProject(task.projectId);
  const { main, subagents } = await loadCrew(project.id);
  const question = { ...incoming, metadata: createdNow() };
  const mentioned = mentionedIn(textOf(question), [main, ...subagents]);
  const speaker = speakerOf(main, mentioned);
  // Without a model nothing is stored.
  await modelFor(speaker, model);
  const history = await saveUserMessage(taskId, question);
  const messages = await convertToModelMessages(history);

  const stream = createUIMessageStream<MokuMessage>({
    originalMessages: history,
    generateId: newId,
    execute: async ({ writer }) => {
      const messageMetadata = { ...createdNow(), agent: tagOf(speaker) };
      writer.write({ type: "start", messageMetadata });
      const id = "answer";
      let hasText = false;
      await runTurn({
        main,
        subagents,
        mentioned,
        messages,
        model,
        signal,
        facts: factsPrompt(project, task),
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
      return error instanceof AppError
        ? error.message
        : "Moku could not get an answer from the model. Try again.";
    },
    onEnd: async ({ responseMessage }) => {
      if (!textOf(responseMessage).trim()) return;
      // Whoever stopped the reply was looking at it, so it is not news.
      const reply = finished(responseMessage);
      await saveReply(taskId, incoming.id, reply, !signal.aborted);
    },
  });

  return createUIMessageStreamResponse({
    stream,
    // Reads a copy to the end, so the reply is saved after a disconnect too.
    consumeSseStream: consumeStream,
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
