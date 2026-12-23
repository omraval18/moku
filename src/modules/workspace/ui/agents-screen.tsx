import { AgentsView } from "@/modules/agents/ui";
import { Screen } from "./screen";

export function AgentsScreen() {
  return (
    <Screen
      title={<h1 className="text-body-medium text-text-primary">Agents</h1>}
    >
      <AgentsView />
    </Screen>
  );
}
