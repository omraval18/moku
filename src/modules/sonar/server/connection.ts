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

/** The user's own account, or the one that whoever runs Moku provides. */
export const storedSonar = async () =>
  (await file().read()) ?? (await includedSonar());

export async function getSonar(): Promise<SonarConnection> {
  const own = await file().read();
  const { organization } = own ?? (await includedSonar()) ?? {};
  if (!organization) {
    return { source: "none", organization: null, organizations: [] };
  }
  if (own)
    return { source: "own", organization, organizations: own.organizations };
  return { source: "included", organization, organizations: [] };
}

const hostHint =
  "The SonarQube account of this Moku does not work. Whoever runs Moku can check MOKU_SONAR_TOKEN.";

const noneHint =
  "The SonarQube account has no organization where Moku may create projects. Create a free one at sonarcloud.io/create-organization, then try again.";

let included: Promise<StoredSonar> | undefined;

/** Found once, because every scan and screen asks for it. */
async function includedSonar(): Promise<StoredSonar | null> {
  const token = process.env.MOKU_SONAR_TOKEN?.trim();
  if (!token) return null;
  included ??= lookUp(token, process.env.MOKU_SONAR_ORGANIZATION?.trim());
  try {
    return await included;
  } catch (error) {
    included = undefined;
    if (!(error instanceof AppError) || error.code !== "invalid_request") {
      throw error;
    }
    throw new AppError("conflict", hostHint);
  }
}

async function lookUp(token: string, wanted?: string): Promise<StoredSonar> {
  const organizations = await organizationsOf(token);
  const organization = wanted
    ? organizations.find(({ key }) => key === wanted)
    : organizations[0];
  if (!organization) {
    throw new AppError("conflict", organizations.length ? hostHint : noneHint);
  }
  return { token, organization, organizations };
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
