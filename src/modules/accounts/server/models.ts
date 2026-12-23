import "server-only";
import type { PlanModel, Provider } from "../contract";
import { listAccounts } from "./accounts";
import { modelName } from "./model-name";
import { grokModelIds } from "./programs";
import { run } from "./tirion";

type Catalog = {
  data: { models: { id: string; available_for_route: boolean }[] };
};

/** The models of every connected plan, best first, as the plans report them. */
export async function listModels(): Promise<PlanModel[]> {
  const accounts = await listAccounts();
  const connected = accounts.filter(({ status }) => status === "connected");
  const lists = await Promise.all(
    connected.map(({ provider }) => modelsOf(provider)),
  );
  return lists.flat();
}

async function modelsOf(provider: Provider): Promise<PlanModel[]> {
  if (provider === "cursor") {
    const ids = await grokIds();
    return ids.map((id) => ({ provider, id, name: modelName(id) }));
  }
  const cached = await readCatalog(provider);
  if (cached.length) return cached;
  // Tirion has not asked this plan yet, or its last try failed.
  await refresh(provider);
  return readCatalog(provider);
}

async function readCatalog(provider: Provider): Promise<PlanModel[]> {
  const args = ["providers", "models", provider, "--json"];
  const { ok, stdout } = await run("tirion", args);
  if (!ok) return [];
  const { data }: Catalog = JSON.parse(stdout);
  return data.models
    .filter((model) => model.available_for_route)
    .map(({ id }) => ({ provider, id, name: modelName(id) }));
}

/** The program takes a second to start, and every message asks for the list. */
const keptMs = 5 * 60_000;
let known: { ids: string[]; at: number } | undefined;

async function grokIds() {
  if (known && Date.now() - known.at < keptMs) return known.ids;
  const ids = await grokModelIds();
  if (ids.length) known = { ids, at: Date.now() };
  return ids;
}

const refreshing = new Map<Provider, Promise<unknown>>();

/** Takes about ten seconds, so callers that arrive meanwhile share one. */
function refresh(provider: Provider) {
  const running =
    refreshing.get(provider) ??
    run("tirion", ["providers", "refresh", "--provider", provider]).finally(
      () => refreshing.delete(provider),
    );
  refreshing.set(provider, running);
  return running;
}
