import "server-only";
import { appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { type LogLine, logLineSchema } from "@/modules/night/contract";

/** Takes tokens out of a message before it is logged or stored. */
export function redact(text: string) {
  let safe = text.replace(/\/\/[^/\s@]+@/g, "//***@");
  safe = safe.replace(/\bgh[a-z]_[\w.-]+/g, "***");
  for (const [name, value] of Object.entries(process.env))
    if (value && value.length >= 8 && /TOKEN|SECRET|API_KEY/.test(name))
      safe = safe.replaceAll(value, "***");
  return safe.slice(0, 2000);
}

/** `run.jsonl`, one line per event, only ever appended to. */
export function createLog(root: string) {
  const file = path.join(root, "run.jsonl");
  let checked = false;

  const text = () =>
    readFile(file, "utf8").catch((error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return "";
      throw error;
    });

  return {
    async write(
      job: string | null,
      agent: string,
      step: string,
      message: string,
    ) {
      const line: LogLine = {
        t: new Date().toISOString(),
        job,
        agent,
        step,
        message: redact(message),
      };
      let start = "";
      if (!checked) {
        await mkdir(root, { recursive: true });
        const before = await text();
        // A kill can leave half a line. Start a new one after it.
        if (before && !before.endsWith("\n")) start = "\n";
        checked = true;
      }
      await appendFile(file, `${start}${JSON.stringify(line)}\n`);
      console.log(`${line.t} ${agent} ${job ?? "-"} ${step}: ${line.message}`);
    },
    async read(): Promise<LogLine[]> {
      return (await text()).split("\n").flatMap((line) => {
        try {
          return [logLineSchema.parse(JSON.parse(line))];
        } catch {
          return [];
        }
      });
    },
  };
}

export type Log = ReturnType<typeof createLog>;
