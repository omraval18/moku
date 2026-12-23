import type { StepOutcome } from "../../ports";

/** A failed agent run that is not a lost provider. `outcome` is what the step should return. */
export class AgentError extends Error {
  constructor(
    readonly outcome: Exclude<StepOutcome["kind"], "done">,
    message: string,
  ) {
    super(message);
    this.name = "AgentError";
  }
}
