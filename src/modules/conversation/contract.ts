import type { UIMessage } from "ai";
import type { PlanModel } from "@/modules/accounts/contract";
import type { AgentTag } from "@/modules/agents/contract";
import type { FileChange } from "@/modules/code/contract";

/** What a subagent did for the main agent. */
export type Report = {
  agent: AgentTag;
  task: string;
  state: "working" | "done" | "failed";
  text: string;
};

/** One thing an agent did with a tool. */
export type Step = {
  kind: "setup" | "read" | "search" | "edit" | "run" | "other";
  /** The file, the search or the command. */
  title: string;
  /** Why, in the agent's words. */
  note?: string;
  state: "running" | "done" | "failed" | "denied" | "stopped";
  /** What a command printed, or why the step failed. */
  output?: string;
  files?: FileChange[];
  /** The report of the subagent that did it. The speaker's own have none. */
  reportId?: string;
};

export type ThreadState = "queued" | "working" | "done" | "failed" | "stopped";

/** An agent's own conversation about one piece of a task, in the background. */
export type Thread = {
  id: string;
  taskId: string;
  /** Counts up per task. The main agent names a thread by it. */
  number: number;
  agent: AgentTag;
  task: string;
  state: ThreadState;
  /** It may change the code. */
  writes: boolean;
  startedAt: string;
  endedAt?: string;
  /** What it is doing right now. Not stored. */
  thought?: string;
};

/** `GET /api/v1/tasks/:taskId/threads`. */
export type ThreadList = {
  threads: Thread[];
  /** The main agent is writing, perhaps unasked. */
  isReplying: boolean;
  /** The newest stored message of the main conversation. */
  lastId: string | null;
};

/** Where a main conversation handed work to a thread. */
export type ThreadRef = Pick<Thread, "id" | "number" | "agent" | "task">;

export const isActive = ({ state }: Pick<Thread, "state">) =>
  state === "queued" || state === "working";

export type MessageMetadata = {
  createdAt: string;
  /** When the reply ended. */
  endedAt?: string;
  /** Saved while the crew was still at work, so the rest is missing. */
  isDraft?: boolean;
  /** Who wrote it. Missing on the user's messages and on older replies. */
  agent?: AgentTag;
};
/** Who is at work, and on what as far as it says. Not stored. */
export type Working = { agent: AgentTag; thought?: string };
type DataParts = {
  /** Only in conversations from before threads. */
  report: Report;
  thread: ThreadRef;
  step: Step;
  working: Working;
};
export type MokuMessage = UIMessage<MessageMetadata, DataParts>;
export type ChatModel = Pick<PlanModel, "provider" | "id">;

/** Body of `POST /api/v1/tasks/:taskId/messages`. The server owns history. */
export type SendMessageBody = {
  message: MokuMessage;
  /** One of `GET /api/v1/models`. Left out, the first one answers. */
  model?: ChatModel;
};
