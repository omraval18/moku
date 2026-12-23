import { afterEach, expect, test, vi } from "vitest";
import { connectSonar, ensureProject, storedSonar } from ".";

afterEach(() => vi.unstubAllGlobals());

/** Answers by path and keeps what was asked. */
function sonar(answers: Record<string, unknown>) {
  const asked: URL[] = [];
  vi.stubGlobal("fetch", async (input: string | URL) => {
    const url = new URL(input);
    asked.push(url);
    const answer = answers[url.pathname];
    return answer === undefined
      ? new Response(null, { status: 401 })
      : Response.json(answer);
  });
  return asked;
}

const organization = (key: string, provision: boolean) => ({
  key,
  name: key,
  actions: { provision },
});
const connection = {
  token: "t".repeat(40),
  organization: { key: "me", name: "me" },
  organizations: [],
};

test("finds the organization that takes new projects", async () => {
  const search = "/api/organizations/search";
  sonar({
    [search]: {
      organizations: [organization("work", false), organization("me", true)],
    },
  });
  await connectSonar(connection.token);
  expect((await storedSonar())?.organization.key).toBe("me");
});

test("stores nothing when SonarQube refuses the token", async () => {
  sonar({});
  await expect(connectSonar(connection.token)).rejects.toThrow(
    "does not know this token",
  );
  expect(await storedSonar()).toBeNull();
});

test("creates a private project unless the repo is known to be public", async () => {
  const missing = {
    "/api/projects/search": { components: [] },
    "/api/projects/create": {},
    "/api/project_branches/rename": {},
  };
  const visibility = async (answers: Record<string, unknown>) => {
    const asked = sonar({ ...missing, ...answers });
    await ensureProject(connection, "Org/App", "main");
    return asked
      .find(({ pathname }) => pathname === "/api/projects/create")
      ?.searchParams.get("visibility");
  };
  expect(await visibility({})).toBe("private");
  expect(await visibility({ "/repos/Org/App": { private: true } })).toBe(
    "private",
  );
  expect(await visibility({ "/repos/Org/App": { private: false } })).toBe(
    "public",
  );
});
