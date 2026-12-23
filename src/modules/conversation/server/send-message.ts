import "server-only";
import {
  consumeStream,
  convertToModelMessages,
  createUIMessageStreamResponse,
  smoothStream,
  streamText,
  type ToolSet,
  toUIMessageStream,
} from "ai";
import { getProject } from "@/modules/projects/server";
import { getTask } from "@/modules/tasks/server";
import { newId } from "@/shared/server";
import type { MokuMessage } from "../contract";
import { saveReply, saveUserMessage } from "./history";
import type { SendMessage } from "./message-schema";
import { chatModel } from "./model";
import { textOf } from "./preview";
import { systemPrompt } from "./prompt";

/**
 * Stores the message and streams the reply. Aborting `signal` stops the model;
 * whatever it wrote until then is kept.
 */
export async function sendMessage(
  taskId: string,
  { message: incoming, model: asked }: SendMessage,
  signal: AbortSignal,
): Promise<Response> {
  const task = await getTask(taskId);
  const project = await getProject(task.projectId);
  const model = await chatModel(asked);
  const history = await saveUserMessage(taskId, {
    ...incoming,
    metadata: createdNow(),
  });

  const result = streamText({
    model,
    instructions: systemPrompt(project, task),
    messages: await convertToModelMessages(history),
    abortSignal: signal,
    // ChatGPT sends its text in bursts. This spreads the words out.
    experimental_transform: smoothStream(),
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream<ToolSet, MokuMessage>({
      stream: result.stream,
      originalMessages: history,
      generateMessageId: newId,
      sendReasoning: false,
      messageMetadata: ({ part }) =>
        part.type === "start" ? createdNow() : undefined,
      onError: () => "Moku could not get an answer from the model. Try again.",
      onEnd: async ({ responseMessage }) => {
        if (!textOf(responseMessage).trim()) return;
        // Whoever stopped the reply was looking at it, so it is not news.
        const reply = finished(responseMessage);
        await saveReply(taskId, incoming.id, reply, !signal.aborted);
      },
    }),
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
