import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { avatarStyles } from "./avatars";
import { loadNight } from "./load";
import { renderPage } from "./page";

/** Writes `report.html` next to the files it reads and returns its path. */
export async function writeReport(root: string) {
  const file = path.join(root, "report.html");
  const page = renderPage(await loadNight(root), await avatarStyles());
  await mkdir(root, { recursive: true });
  await writeFile(file, page);
  return file;
}
