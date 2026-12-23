import { stripVTControlCharacters } from "node:util";

const hosts = ["openai.com", "chatgpt.com"];

function isSignInUrl(value: string) {
  if (!URL.canParse(value)) return false;
  const { protocol, hostname, username, password } = new URL(value);
  return (
    protocol === "https:" &&
    !username &&
    !password &&
    hosts.some((host) => hostname === host || hostname.endsWith(`.${host}`))
  );
}

/** The page and one-time code in the output of `tirion auth login --device`. */
export function parseDeviceLogin(output: string) {
  const text = stripVTControlCharacters(output);
  // The trailing space proves a line is complete, not cut between two chunks.
  const url = text
    .match(/https:\/\/\S+(?=\s)/g)
    ?.find((candidate) => isSignInUrl(candidate));
  const code = text.match(
    /enter this code\s+([A-Z0-9]+(?:-[A-Z0-9]+)+)\s/,
  )?.[1];
  return url && code ? { url, code } : null;
}
