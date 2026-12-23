import type { SampleProject } from "./types.ts";

export const dataJobs: SampleProject = {
  id: "data-jobs",
  name: "Data Jobs",
  repo: "sample-org/data-jobs",
  avatar: "docs",
  tasks: [
    {
      id: "sample-6",
      title: "Tidy the export retry loop",
      state: "queued",
      ago: 2.4,
      job: {
        file: "jobs/export/retry.py",
        issues: ["python:S3776", "python:S5754"],
      },
      turns: [],
    },
    {
      id: "sample-9",
      title: "Stop using a weak hash for file keys",
      state: "ready",
      ago: 7,
      unread: true,
      job: {
        file: "jobs/ingest/keys.py",
        issues: ["python:S4790"],
        step: "gate",
        pr: 41,
      },
      turns: [
        [
          "assistant",
          "PR ready: #41. File keys now use SHA-256. Existing keys stay readable, and new files get the longer key.",
        ],
      ],
    },
    {
      id: "sample-13",
      title: "Legacy report builder",
      state: "skipped",
      ago: 49,
      settled: true,
      job: {
        file: "jobs/reports/legacy_builder.py",
        issues: ["python:S1542", "python:S107"],
        step: "judge",
        try: 2,
        lastError: "No tests cover this file.",
      },
      turns: [
        [
          "assistant",
          "Skipped. No tests cover this file, so I could not show that a fix is safe.",
        ],
      ],
    },
  ],
};
