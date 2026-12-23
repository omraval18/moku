import "server-only";
import { AppError, jsonFile, newId } from "@/shared/server";
import type { CreateProject, Project } from "../contract";
import { pickAvatar } from "./avatar";

const projects = () => jsonFile<Project[]>(["projects"], []);

export const listProjects = () => projects().read();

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
    const avatar = input.avatar ?? pickAvatar(current);
    const createdAt = new Date().toISOString();
    return [...current, { ...input, id, avatar, createdAt }];
  });
  return all[all.length - 1];
}

/** GitHub ignores case in owner and repo names. */
const isSameRepo = (a: string, b: string) =>
  a.toLowerCase() === b.toLowerCase();
