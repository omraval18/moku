import "server-only";
import { existsSync } from "node:fs";
import { chmod, mkdir, readFile, writeFile } from "node:fs/promises";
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
  // Before each script pnpm would try to install again, which needs a network.
  pnpm_config_verify_deps_before_run: "false",
  ...noUploads,
});

// The OAuth binding is where Tirion keeps the ChatGPT sign-in; login needs it.
const profiles: Record<string, string> = {
  chatgpt: `service = "openai_codex"
authentication = { primary = { source = "oauth", scope = "user", id = "chatgpt" } }`,
};

const refusal = JSON.stringify({
  hookSpecificOutput: {
    hookEventName: "PermissionRequest",
    decision: {
      behavior: "deny",
      message:
        "Moku does not allow this. Stay inside the project folder, without the network, and go on without it.",
    },
  },
});

/**
 * Nobody is there to say yes. Without this, the first question an agent asks
 * would end its whole run. With it, the agent hears no and goes on.
 */
export const refuseRequests = [
  "--hooks-config",
  JSON.stringify({
    hooks: {
      PermissionRequest: [
        {
          matcher: "*",
          hooks: [{ type: "command", command: `printf '%s' '${refusal}'` }],
        },
      ],
    },
  }),
];

const sandboxStart = "# Written by Moku. Changes here are lost.";
const sandboxEnd = "# End of Moku's part.";

/**
 * A command of an agent reads system files, its project and these folders. It
 * must not find Moku's secrets or the user's own files. A folder that does not
 * exist would stop every command.
 */
function sandbox() {
  const node = path.resolve(path.dirname(process.execPath), "..");
  const roots = ["/opt/homebrew", "/usr/local", node].filter(existsSync);
  return `${sandboxStart}
[permissions.shell_sandbox]
macos_strict_read_roots = true
additional_read_roots = ${JSON.stringify([...new Set(roots)])}
${sandboxEnd}
`;
}

async function writeSettings() {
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
  const from = current.indexOf(sandboxStart);
  const to = current.indexOf(sandboxEnd);
  const own =
    from < 0
      ? current || "schema_version = 1\n"
      : current.slice(0, from) + current.slice(to + sandboxEnd.length + 1);
  const next = `${own.trimEnd()}\n${missing.join("")}\n${sandbox()}`;
  if (next !== current) await writeFile(file, next, { mode: 0o600 });
}

let writing: Promise<void> | undefined;

/** Sets up the `chatgpt` profile and what commands may read. */
export function ensureProfiles() {
  writing ??= writeSettings().finally(() => {
    writing = undefined;
  });
  return writing;
}

export const run = (command: string, args: string[]) =>
  runWith({ env: tirionEnv(), cwd: tirionHome() }, command, args);
