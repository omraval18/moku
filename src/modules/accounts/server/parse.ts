import { stripVTControlCharacters } from "node:util";

const chatGptHosts = ["openai.com", "chatgpt.com"];
const cursorHosts = ["cursor.com", "x.ai"];

function isSignInUrl(value: string, hosts: string[]) {
  if (!URL.canParse(value)) return false;
  const { protocol, hostname, username, password } = new URL(value);
  return (
    protocol === "https:" &&
    !username &&
    !password &&
    hosts.some((host) => hostname === host || hostname.endsWith(`.${host}`))
  );
}

const signInUrl = (text: string, hosts: string[]) =>
  text
    .match(/https:\/\/\S+(?=\s)/g)
    ?.find((candidate) => isSignInUrl(candidate, hosts));

/** The page and one-time code in the output of `tirion auth login --device`. */
export function parseDeviceLogin(output: string) {
  const text = stripVTControlCharacters(output);
  // The trailing space proves a line is complete, not cut between two chunks.
  const url = signInUrl(text, chatGptHosts);
  const code = text.match(
    /enter this code\s+([A-Z0-9]+(?:-[A-Z0-9]+)+)\s/,
  )?.[1];
  return url && code ? { url, code } : null;
}

/** The page in the output of `grok login`. It shows a code only at times. */
export function parseLinkLogin(output: string) {
  const text = stripVTControlCharacters(output);
  const url = signInUrl(text, cursorHosts);
  const code = text.match(/code:?\s+([A-Z0-9]{4}-[A-Z0-9]{4})\s/)?.[1] ?? null;
  return url ? { url, code } : null;
}

/** The ids in the output of `grok models`, the plan's default first. */
export function parseGrokModels(output: string) {
  const rows = [...output.matchAll(/^\s+([*-])\s+([\w.:/-]+)/gm)];
  const ids = rows
    .toSorted(([, a], [, b]) => Number(b === "*") - Number(a === "*"))
    .map(([, , id]) => id);
  // "default" is no model, only the wish to let Cursor choose.
  return ids.filter((id) => id !== "default");
}
