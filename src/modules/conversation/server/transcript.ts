type Message = { role: string; content: string | { type: string }[] };

const textOf = ({ content }: Message) =>
  typeof content === "string"
    ? content
    : content
        .map((part) => ("text" in part ? String(part.text) : ""))
        .join("\n");

/** Tirion takes one prompt, so earlier messages go in as quoted data. */
export function toPrompt(messages: Message[]) {
  const instructions = messages
    .filter(({ role }) => role === "system")
    .map(textOf)
    .join("\n\n");
  const talk = messages.filter(({ role }) => role !== "system");
  const latest = talk.at(-1);
  if (!latest) throw new Error("There is no message to answer");
  const earlier = talk
    .slice(0, -1)
    .map((message) => ({ from: message.role, text: textOf(message) }));
  if (!earlier.length) return { instructions, text: textOf(latest) };
  const data = JSON.stringify(earlier).replaceAll("<", "\\u003c");
  return {
    instructions,
    text: `<conversation_so_far>\n${data}\n</conversation_so_far>\n\nAnswer the developer's new message:\n\n${textOf(latest)}`,
  };
}
