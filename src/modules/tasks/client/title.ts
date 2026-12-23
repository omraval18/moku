const MAX_LENGTH = 60;

/** A task title from the first message: its first line, cut at a word. */
export function titleFrom(text: string) {
  const line = text.trim().split("\n", 1)[0].replace(/\s+/g, " ").trim();
  if (line.length <= MAX_LENGTH) return line;
  const cut = line.slice(0, MAX_LENGTH);
  return `${cut.slice(0, cut.lastIndexOf(" ")) || cut}…`;
}
