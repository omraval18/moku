/** What a tool gave back, in the words of the program that ran it. */
export type ToolResult = {
  status: "done" | "failed" | "denied";
  content: Record<string, unknown>;
};
export type AgentEvent =
  /** The model is asked again. What it says next is a new text. */
  | { type: "turn" }
  | { type: "text"; text: string }
  | { type: "thought"; text: string }
  | { type: "call"; id: string; name: string; input: Record<string, unknown> }
  | { type: "result"; id: string; name: string; result: ToolResult }
  | { type: "usage"; input: number; output: number }
  /** It ran out of time or steps, or gave up. */
  | { type: "unfinished"; reason: string };

const tirionStatus: Record<string, ToolResult["status"]> = {
  Success: "done",
  Denied: "denied",
};

/** One line of either agent program's output, when it matters here. */
export function readEvent(line: string): AgentEvent | undefined {
  const event = JSON.parse(line);
  const { data } = event;
  switch (event.type) {
    case "started":
      return { type: "turn" };
    case "text":
    case "text_delta":
      return { type: "text", text: data };
    case "reasoning_delta":
      return { type: "thought", text: data };
    case "tool_call_started":
      return {
        type: "call",
        id: data.call_id,
        name: data.name,
        input: data.arguments ?? {},
      };
    case "tool_call_completed":
      return {
        type: "result",
        id: data.call_id,
        name: data.tool_name,
        result: {
          status: tirionStatus[data.status] ?? "failed",
          content: data.content ?? {},
        },
      };
    case "tool_call":
      return {
        type: "call",
        id: event.toolCallId,
        name: event.toolName ?? event.title ?? "tool",
        input: event.rawInput ?? {},
      };
    case "tool_call_update": {
      const { status, rawOutput } = event;
      if (status !== "completed" && status !== "failed") return;
      return {
        type: "result",
        id: event.toolCallId,
        name: event.toolName ?? "tool",
        result: {
          status: status === "failed" ? "failed" : "done",
          content: typeof rawOutput === "object" && rawOutput ? rawOutput : {},
        },
      };
    }
    case "run_outcome":
      if (data?.outcome?.status !== "incomplete") return;
      return { type: "unfinished", reason: data.outcome.reason ?? "" };
    case "completed":
    case "end": {
      const usage = event.type === "end" ? event.usage : data?.cost;
      if (!usage) return;
      const { input_tokens: input = 0, output_tokens: output = 0 } = usage;
      return { type: "usage", input, output };
    }
    case "error":
      throw new Error(event.message ?? "The agent program failed");
  }
}
