import { listProjects } from "@/modules/projects/server";
import {
  chooseOrganizationSchema,
  connectSonarSchema,
} from "@/modules/sonar/contract";
import {
  chooseOrganization,
  connectSonar,
  disconnectSonar,
  getSonar,
  scanState,
} from "@/modules/sonar/server";
import { route } from "@/shared/server";

export const GET = route({}, getSonar);

export const PUT = route({ body: connectSonarSchema }, async ({ body }) => {
  const connection = await connectSonar(body.token);
  // Goes on after the answer. Each project shows how its scan went.
  for (const project of await listProjects()) void scanState(project);
  return connection;
});

export const PATCH = route({ body: chooseOrganizationSchema }, ({ body }) =>
  chooseOrganization(body.organization),
);

export const DELETE = route({}, disconnectSonar);
