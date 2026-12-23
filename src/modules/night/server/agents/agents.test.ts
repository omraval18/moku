import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { ProviderLost } from "../../ports";
import { createAgents } from ".";

const dir = mkdtempSync(join(tmpdir(), "moku-agents-"));
const bin = join(dir, "tirion");
// A stand-in for Tirion: it records its environment and plays `reply.json`.
writeFileSync(
  bin,
  `#!/usr/bin/env node
const fs = require("node:fs");
const dir = ${JSON.stringify(dir)};
fs.readFileSync(0);
fs.writeFileSync(dir + "/env.json", JSON.stringify(process.env));
const { code, out } = JSON.parse(fs.readFileSync(dir + "/reply.json"));
if (out) process.stdout.write(JSON.stringify(out));
process.exitCode = code;
`,
);
chmodSync(bin, 0o755);

const worker = { name: "Any", model: null, persona: "Be brief.", packs: [] };
const agents = createAgents({
  tirionHome: join(dir, "home"),
  crew: { scout: worker, fixer: worker, reviewers: [worker] },
  testCommand: "pnpm test",
  bin,
});
const fix = () =>
  agents.fix({
    worktree: dir,
    file: "a.ts",
    brief: "b",
    lastError: null,
    session: null,
  });
const reply = (code: number, out?: object) =>
  writeFileSync(join(dir, "reply.json"), JSON.stringify({ code, out }));
const result = (status: string, more: object = {}) => ({
  outcome: { status },
  model_steps: 1,
  ...more,
});

describe("agents on Tirion", () => {
  it("never hands a token to the child", async () => {
    vi.stubEnv("GITHUB_TOKEN", "secret-gh");
    vi.stubEnv("GH_TOKEN", "secret-gh");
    vi.stubEnv("SONAR_TOKEN", "secret-sonar");
    reply(
      0,
      result("completed", {
        session_id: "sess_1",
        final_text: "done",
        usage: { turn: { input_tokens: 5, output_tokens: 2 } },
      }),
    );
    await expect(fix()).resolves.toEqual({
      text: "done",
      session: "sess_1",
      tokens: 7,
    });
    const env = readFileSync(join(dir, "env.json"), "utf8");
    expect(env).not.toContain("secret-");
    expect(env).toContain("TIRION_HOME");
    expect(env).toContain("TIRION_DISABLE_TRACE_UPLOADS");
  });

  it.each([
    [1, result("incomplete"), "retry"],
    [1, result("failed", { model_steps: 0 }), ProviderLost],
    [1, result("failed", { error: "429 rate limit" }), ProviderLost],
    [2, undefined, "stop"],
    [3, undefined, "stop"],
    [75, result("failed"), ProviderLost],
    [130, result("cancelled"), "wait"],
    [143, result("cancelled"), "retry"],
  ])("exit %i", async (code, out, expected) => {
    reply(code, out);
    const failure = await fix().catch((error) => error);
    if (typeof expected === "string") expect(failure.outcome).toBe(expected);
    else expect(failure).toBeInstanceOf(expected);
  });
});
