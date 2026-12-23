import type { SampleProject } from "./types.ts";

export const billingApi: SampleProject = {
  id: "billing-api",
  name: "Billing API",
  repo: "sample-org/billing-api",
  avatar: "spooky",
  tasks: [
    {
      id: "sample-2",
      title: "Close the invoice file reader",
      state: "ready",
      ago: 0.6,
      unread: true,
      job: {
        file: "src/main/java/billing/InvoiceReader.java",
        issues: ["java:S2095"],
        step: "gate",
        pr: 128,
      },
      turns: [
        [
          "assistant",
          "PR ready: #128. The reader now sits in a try-with-resources block, so the file handle is released even when parsing fails. The quality gate passed.",
        ],
      ],
    },
    {
      id: "sample-3",
      title: "Replace the SQL string in refunds",
      state: "needs_you",
      ago: 1.2,
      unread: true,
      job: {
        file: "src/main/java/billing/RefundDao.java",
        issues: ["java:S2077"],
        step: "judge",
        try: 3,
        lastError:
          "Two refund tests fail once the query uses bound parameters.",
      },
      turns: [
        [
          "assistant",
          "I stopped after three tries. Two refund tests expect the old query text. Should the tests change, or the query stay as it is?",
        ],
        ["user", "Which tests are they?"],
        [
          "assistant",
          "`RefundDaoTest.buildsQueryForRegion` and `RefundDaoTest.buildsQueryForDate`. Both compare the SQL string, not the rows it returns.",
        ],
      ],
    },
    {
      id: "sample-11",
      title: "Explain the cognitive complexity rule",
      state: "idle",
      ago: 26,
      settled: true,
      turns: [
        ["user", "What does java:S3776 measure?"],
        [
          "assistant",
          "It scores how hard a method is to follow. Each branch adds to the score, and nested branches add more. The default limit is 15.",
        ],
        ["user", "Thanks, that helps."],
      ],
    },
  ],
};
