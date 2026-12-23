import "server-only";
import { AppError, jsonFile, newId } from "@/shared/server";

/** A named list in one JSON file. Names are unique, whatever their case. */
export function collection<T extends { id: string; name: string }>(
  file: string,
  label: string,
  starter: T[],
) {
  const store = () => jsonFile<T[]>([file], starter);

  const checkName = (all: T[], { id, name }: T) => {
    const isTaken = all.some(
      (item) =>
        item.id !== id && item.name.toLowerCase() === name.toLowerCase(),
    );
    if (isTaken) throw new AppError("conflict", `"${name}" already exists`);
  };
  const checkKnown = (all: T[], id: string) => {
    if (!all.some((item) => item.id === id)) {
      throw new AppError("not_found", `${label} not found`);
    }
  };

  return {
    list: () => store().read(),
    async create(input: Omit<T, "id">) {
      const item = { ...input, id: newId() } as T;
      await store().update((all) => {
        checkName(all, item);
        return [...all, item];
      });
      return item;
    },
    async update(id: string, input: Omit<T, "id">) {
      const all = await store().update((all) => {
        checkKnown(all, id);
        checkName(all, { ...input, id } as T);
        // Keeps what the input does not carry, such as a skill's source.
        return all.map((item) =>
          item.id === id ? { ...item, ...input } : item,
        );
      });
      return all.find((item) => item.id === id) as T;
    },
    async remove(id: string, { keepOne = false } = {}) {
      await store().update((all) => {
        checkKnown(all, id);
        if (keepOne && all.length === 1) {
          throw new AppError("conflict", "Moku needs at least one agent");
        }
        return all.filter((item) => item.id !== id);
      });
    },
  };
}
