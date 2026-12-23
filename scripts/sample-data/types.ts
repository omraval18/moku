import type { Project } from "../../src/modules/projects/contract.ts";
import type { Job, TaskState } from "../../src/modules/tasks/contract.ts";

export type SampleTask = {
  id: string;
  title: string;
  state: TaskState;
  /** Hours since the last activity. */
  ago: number;
  unread?: boolean;
  settled?: boolean;
  job?: Partial<Job> & Pick<Job, "file" | "issues">;
  turns: ["user" | "assistant", string][];
};

export type SampleProject = Omit<Project, "createdAt"> & {
  tasks: SampleTask[];
};
