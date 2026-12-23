import "server-only";
import { appendFile, chmod, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { plainEnv } from "./env";
import { runWith } from "./run";

/** Moku's own Tirion config and sign-in, apart from the user's `~/.tirion`. */
export const tirionHome = () =>
  path.resolve(
    /* turbopackIgnore: true */ process.env.MOKU_TIRION_HOME || ".data/tirion",
  );

/** Some Tirion builds upload whole sessions, with the user's code, by default. */
export const noUploads = { TIRION_DISABLE_TRACE_UPLOADS: "1" };

export const tirionEnv = (): NodeJS.ProcessEnv => ({
  ...plainEnv(),
  TIRION_HOME: tirionHome(),
  ...noUploads,
});

// The OAuth binding is where Tirion keeps the ChatGPT sign-in; login needs it.
const profiles: Record<string, string> = {
  chatgpt: `service = "openai_codex"
authentication = { primary = { source = "oauth", scope = "user", id = "chatgpt" } }`,
};

async function writeProfiles() {
  const folder = path.join(tirionHome(), "config");
  await mkdir(folder, { recursive: true, mode: 0o700 });
  await chmod(tirionHome(), 0o700);
  const file = path.join(folder, "user-settings.toml");
  const current = await readFile(file, "utf8").catch((error) => {
    if (error.code === "ENOENT") return "";
    throw error;
  });
  const missing = Object.entries(profiles)
    .filter(([name]) => !current.includes(`[provider_profiles.${name}]`))
    .map(([name, body]) => `\n[provider_profiles.${name}]\n${body}\n`);
  if (!missing.length) return;
  const header = current ? "" : "schema_version = 1\n";
  await appendFile(file, header + missing.join(""), { mode: 0o600 });
}

let writing: Promise<void> | undefined;

/** Creates the `chatgpt` provider profile once. */
export function ensureProfiles() {
  writing ??= writeProfiles().finally(() => {
    writing = undefined;
  });
  return writing;
}

export const run = (command: string, args: string[]) =>
  runWith({ env: tirionEnv(), cwd: tirionHome() }, command, args);
