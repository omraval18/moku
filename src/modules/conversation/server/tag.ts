import type { AgentTag } from "@/modules/agents/contract";

export const tagOf = ({ id, name, avatar }: AgentTag): AgentTag => ({
  id,
  name,
  avatar,
});
