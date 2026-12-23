import type { Agent, Crew, Skill } from "../contract";

/** What a new install starts with. Everything here can be edited. */
export const starterSkills: Skill[] = [
  {
    id: "small-safe-fix",
    name: "Small safe fix",
    description: "Keeps a change small and easy to review.",
    content:
      "- Make the smallest change that removes the cause.\n- Keep public names, types and behaviour.\n- Never silence a rule or weaken a test.\n- Cover the changed lines with a test.",
  },
  {
    id: "security-review",
    name: "Security review",
    description: "What to look for in a security check.",
    content:
      "Check these in order, and name the file and line for each finding:\n1. Input that reaches SQL, a shell, a path, HTML or a URL without checks.\n2. Missing permission checks on a changed path.\n3. Secrets in code, logs or errors.\n4. Weak hashing, random numbers or TLS settings.\n5. New packages, and data sent to other services.\nReport only what an attacker could use, with one sentence on how.",
  },
];

const shared = { model: null };

export const starterAgents: Agent[] = [
  {
    ...shared,
    id: "scout",
    name: "Scout",
    role: "coordinator",
    description: "Reads the issue, plans the work and talks to you.",
    instructions:
      "Find the cause before you suggest a fix. Hand work to a subagent only when it knows more than you do.",
    avatar: { shape: "scout", mood: "happy", color: "#ff9f1c" },
    skillIds: [],
  },
  {
    ...shared,
    id: "fixer",
    name: "Fixer",
    role: "implementer",
    description: "Writes the code change and its test.",
    instructions: "Make the change, then check that it works.",
    avatar: { shape: "fixer", mood: "wink", color: "#ff5a36" },
    skillIds: ["small-safe-fix"],
  },
  {
    ...shared,
    id: "reviewer",
    name: "Reviewer",
    role: "reviewer",
    description: "Looks for changed behaviour and missed cases.",
    instructions: "Assume the change is wrong until the code proves it right.",
    avatar: { shape: "tester", mood: "sus", color: "#d6ff2e" },
    skillIds: [],
  },
  {
    ...shared,
    id: "guard",
    name: "Guard",
    role: "security",
    description: "Looks for security holes.",
    instructions: "Report real risks only. Say so when you find none.",
    avatar: { shape: "guard", mood: "cool", color: "#ff8ac9" },
    skillIds: ["security-review"],
  },
];

export const starterCrew: Crew = {
  mainId: "scout",
  subagentIds: ["fixer", "reviewer", "guard"],
  instructions: "",
};
