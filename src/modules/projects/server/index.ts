import "server-only";
import { AppError, jsonFile, newId } from "@/shared/server";
import { type CreateProject, type Project, projectColors } from "../contract";
import { pickColor } from "./color";

const projects = () => jsonFile<Project[]>(["projects"], []);

/** Older projects hold the name of a character, so they get a color here. */
export async function listProjects(): Promise<Project[]> {
  const colored: Project[] = [];
  for (const project of await projects().read()) {
    const isKnown = projectColors.some((color) => color === project.avatar);
    const avatar = isKnown ? project.avatar : pickColor(colored);
    colored.push({ ...project, avatar });
  }
  return colored;
}

export async function getProject(id: string): Promise<Project> {
  const project = (await listProjects()).find((item) => item.id === id);
  if (!project) throw new AppError("not_found", "Project not found");
  return project;
}

export async function createProject(input: CreateProject): Promise<Project> {
  const id = newId();
  const all = await projects().update((current) => {
    if (current.some(({ repo }) => isSameRepo(repo, input.repo))) {
      throw new AppError("conflict", "This repo already has a project");
    }
    const avatar = input.avatar ?? pickColor(current);
    const createdAt = new Date().toISOString();
    return [...current, { ...input, id, avatar, createdAt }];
  });
  return all[all.length - 1];
}

/** GitHub ignores case in owner and repo names. */
const isSameRepo = (a: string, b: string) =>
  a.toLowerCase() === b.toLowerCase();
