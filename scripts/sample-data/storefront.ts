import type { SampleProject } from "./types.ts";

export const storefront: SampleProject = {
  id: "storefront",
  name: "Storefront",
  repo: "sample-org/storefront",
  avatar: "bloom",
  tasks: [
    {
      id: "sample-1",
      title: "Simplify the checkout total",
      state: "running",
      ago: 0.1,
      job: {
        file: "src/checkout/total.ts",
        issues: ["typescript:S3776", "typescript:S1854"],
        step: "review",
      },
      turns: [
        [
          "assistant",
          "The fix for `total.ts` passed the judge. A reviewer is reading the diff now.",
        ],
      ],
    },
    {
      id: "sample-4",
      title: "Remove dead code from the cart",
      state: "running",
      ago: 1.5,
      job: {
        file: "src/cart/cart-store.ts",
        issues: ["typescript:S1481", "typescript:S1128"],
        step: "fix",
        try: 2,
        lastError:
          "The type check failed: `CartLine` is still used by the mini cart.",
      },
      turns: [
        [
          "assistant",
          "The first try removed a type the mini cart still uses. Trying again with a smaller change.",
        ],
      ],
    },
    {
      id: "sample-8",
      title: "What should we fix first?",
      state: "idle",
      ago: 4,
      turns: [
        ["user", "What should we fix first in this repo?"],
        [
          "assistant",
          "Start with bugs in checkout, since they reach customers. Leave naming and style rules for later. Which files change most often?",
        ],
      ],
    },
    {
      id: "sample-12",
      title: "Label the search field",
      state: "ready",
      ago: 30,
      settled: true,
      job: {
        file: "src/search/search-box.tsx",
        issues: ["typescript:S6853"],
        step: "gate",
        pr: 312,
      },
      turns: [
        [
          "assistant",
          "PR ready: #312. The label is now tied to the search input, so screen readers announce it.",
        ],
      ],
    },
  ],
};
