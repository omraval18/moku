import "server-only";
import { z } from "zod";
import { AppError, jsonFile } from "@/shared/server";
import type { SonarConnection, SonarOrganization } from "../contract";
import { createRequest, SonarError } from "./request";

export type StoredSonar = {
  /** It never leaves the server, except to SonarQube. */
  token: string;
  organization: SonarOrganization;
  organizations: SonarOrganization[];
};

const file = () => jsonFile<StoredSonar | null>(["sonar"], null);

const organizationsPage = z.object({
  organizations: z.array(
    z.object({
      key: z.string(),
      name: z.string(),
      actions: z.object({ provision: z.boolean().optional() }).optional(),
    }),
  ),
});

export const storedSonar = () => file().read();

export async function getSonar(): Promise<SonarConnection> {
  const { organization = null, organizations = [] } =
    (await storedSonar()) ?? {};
  return { organization, organizations };
}

/** The token is all Moku asks for. It finds the organization by itself. */
export async function connectSonar(token: string): Promise<SonarConnection> {
  const organizations = await organizationsOf(token);
  if (!organizations.length) {
    throw new AppError(
      "conflict",
      "This SonarQube account has no organization where it may create projects. Create a free one on SonarQube, then connect again.",
    );
  }
  const [organization] = organizations;
  await file().update(() => ({ token, organization, organizations }));
  return getSonar();
}

async function organizationsOf(token: string): Promise<SonarOrganization[]> {
  try {
    const { organizations } = organizationsPage.parse(
      await createRequest({ token })("/api/organizations/search", {
        member: "true",
        ps: "100",
      }),
    );
    return organizations
      .filter(({ actions }) => actions?.provision)
      .map(({ key, name }) => ({ key, name }));
  } catch (error) {
    if (!(error instanceof SonarError)) throw error;
    if (error.status !== 401) throw error.toAppError();
    throw new AppError(
      "invalid_request",
      "SonarQube does not know this token. Create a new one and paste all of it.",
    );
  }
}

export async function chooseOrganization(key: string) {
  await file().update((current) => {
    const organization = current?.organizations.find(
      (item) => item.key === key,
    );
    if (!current || !organization) {
      throw new AppError("not_found", "This organization is not connected.");
    }
    return { ...current, organization };
  });
  return getSonar();
}

export const disconnectSonar = () => file().remove();
