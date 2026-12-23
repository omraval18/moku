import { z } from "zod";
import { AgentError } from "./errors";
import { type Run, runTirion } from "./tirion";

/** Runs with `--output-schema`, or reads the JSON from the text where the model route has none. */
export async function askJson<T>(run: Run, schema: z.ZodType<T>) {
  const jsonSchema = JSON.stringify(z.toJSONSchema(schema), (key, value) =>
    key === "$schema" ? undefined : value,
  );
  let result: Awaited<ReturnType<typeof runTirion>>;
  try {
    result = await runTirion({
      ...run,
      args: [...run.args, "--output-schema", jsonSchema],
    });
  } catch (error) {
    const unsupported =
      error instanceof AgentError &&
      error.message.includes("--output-schema is not supported");
    if (!unsupported) throw error;
    result = await runTirion(run);
  }
  const { structured, ...agentRun } = result;
  const value = schema.safeParse(structured ?? fromText(agentRun.text));
  if (!value.success) {
    throw new AgentError(
      "retry",
      `The agent gave no valid answer: ${agentRun.text.slice(0, 500)}`,
    );
  }
  return { ...agentRun, value: value.data };
}

function fromText(text: string): unknown {
  try {
    return JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
  } catch {
    return undefined;
  }
}
