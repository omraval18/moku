import "server-only";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { stringify } from "yaml";
import { jsonFile } from "@/shared/server";
import type { Skill } from "../contract";

export type SkillFile = { path: string; content: string };
/** A skill as a folder that Tirion finds and an agent opens when it needs it. */
export type SkillPack = {
  folder: string;
  description: string;
  content: string;
  files: SkillFile[];
};

export const skillFiles = (skillId: string) =>
  jsonFile<SkillFile[]>(["skill-files", skillId], []);

/** Short skills go into the prompt. The rest would cost tokens on every turn. */
const maxInPrompt = 4_000;
export const isPack = ({ content, source }: Skill) =>
  content.length > maxInPrompt || Boolean(source?.files);

/** Marks Moku's folders, so none can clash with a skill of the repo. */
const prefix = "moku-";

export async function packOf(skill: Skill): Promise<SkillPack> {
  const slug = skill.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return {
    folder: `${prefix}${slug}-${skill.id.slice(0, 4).toLowerCase()}`,
    description: skill.description || skill.name,
    content: skill.content,
    files: await skillFiles(skill.id).read(),
  };
}

export const skillsFolder = ".agents/skills";
/** For git's exclude file, so a skill never ends up in a commit. */
export const skillsPattern = `/${skillsFolder}/${prefix}*/`;

/** Puts exactly these skills below `root`, in place of what Moku put there before. */
export async function writePacks(root: string, packs: SkillPack[]) {
  const base = path.join(root, skillsFolder);
  const old = await readdir(base).catch(() => []);
  for (const name of old.filter((name) => name.startsWith(prefix))) {
    await rm(path.join(base, name), { recursive: true, force: true });
  }
  await addPacks(root, packs);
}

/** Leaves other agents' skills alone, which they may be reading right now. */
export async function addPacks(root: string, packs: SkillPack[]) {
  const base = path.join(root, skillsFolder);
  for (const { folder, description, content, files } of packs) {
    const header = stringify({ name: folder, description });
    const main = {
      path: "SKILL.md",
      content: `---\n${header}---\n${content}\n`,
    };
    for (const file of [...files, main]) {
      const target = path.join(base, folder, file.path);
      await mkdir(path.dirname(target), { recursive: true });
      const now = await readFile(target, "utf8").catch(() => null);
      if (now !== file.content) await writeFile(target, file.content);
    }
  }
}
