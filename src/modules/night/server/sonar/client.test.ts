import { expect, it } from "vitest";
import { createSonar } from "./client";

/** Answers each poll with the next response. */
function sonar(...responses: Response[]) {
  return createSonar({
    projectKey: "owner_repo",
    organization: "owner",
    token: "token",
    fetch: async () => responses.shift() ?? Response.json({ pullRequests: [] }),
    sleep: async () => {},
  });
}

const pull = { pr: 1, sha: "new", branch: "moku/a" };

const analysed = (sha: string, qualityGateStatus: string) =>
  Response.json({
    pullRequests: [{ commit: { sha }, status: { qualityGateStatus } }],
  });

it("passes only on the check of the exact commit", async () => {
  const stale = analysed("old", "OK");
  const down = new Response(null, { status: 503 });

  await expect(
    sonar(stale, down, analysed("new", "ERROR")).gate(pull),
  ).resolves.toBe("failed");
  await expect(sonar(analysed("old", "OK")).gate(pull)).resolves.toBe(
    "pending",
  );
});
