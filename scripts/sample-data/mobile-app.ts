import type { SampleProject } from "./types.ts";

export const mobileApp: SampleProject = {
  id: "mobile-app",
  name: "Mobile App",
  repo: "sample-org/mobile-app",
  avatar: "deps",
  tasks: [
    {
      id: "sample-5",
      title: "Split the sync function",
      state: "running",
      ago: 2,
      job: {
        file: "src/sync/run-sync.ts",
        issues: ["typescript:S3776", "typescript:S107"],
        step: "gate",
        pr: 57,
      },
      turns: [["assistant", "The PR is open and SonarQube is analysing it."]],
    },
    {
      id: "sample-7",
      title: "Handle promises in push setup",
      state: "queued",
      ago: 2.5,
      job: {
        file: "src/push/register.ts",
        issues: ["typescript:S4123"],
      },
      turns: [],
    },
    {
      id: "sample-10",
      title: "Generated API client",
      state: "skipped",
      ago: 8,
      job: {
        file: "src/api/generated/client.ts",
        issues: ["typescript:S1192", "typescript:S3776"],
        step: "brief",
        lastError: "The file is generated, so a fix would be overwritten.",
      },
      turns: [
        [
          "assistant",
          "Skipped. This file is generated from the API schema, so any fix would be lost on the next build. Consider excluding it from analysis.",
        ],
      ],
    },
    {
      id: "sample-14",
      title: "Pick a null check style",
      state: "needs_you",
      ago: 52,
      job: {
        file: "src/profile/avatar.tsx",
        issues: ["typescript:S6582"],
        step: "review",
        lastError:
          "The reviewer found a change in behaviour for empty strings.",
      },
      turns: [
        [
          "assistant",
          "Optional chaining changes what happens with an empty avatar URL. Should an empty URL show the placeholder?",
        ],
      ],
    },
  ],
};
