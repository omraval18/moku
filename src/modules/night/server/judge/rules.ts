import { parseDiff } from "./diff";
import { isAllowed, isTest } from "./paths";

const maxChangedLines = 80;

const banned: [string, RegExp][] = [
  ["NOSONAR", /NOSONAR/],
  ["eslint-disable", /eslint-disable/],
  ["a TypeScript suppression", /@ts-(ignore|expect-error|nocheck)/],
  [
    ".skip or .only",
    /\b(it|test|describe|suite|context)(\.\w+)*\.(skip|only|todo)\b|\bx(it|test|describe)\s*\(/,
  ],
];

const declaresTest =
  /^\s*((it|test)(\.\w+)*\s*[(`]|(async )?def test|func Test)/;

/** The reasons to reject a change before any code of it runs. */
export function checkDiff(target: string, diff: string): string[] {
  const files = parseDiff(diff);
  if (files.length === 0) return ["There is no diff."];

  const reasons: string[] = [];
  let changed = 0;
  for (const { path, added, removed } of files) {
    changed += added.length + removed.length;
    if (!isAllowed(path, target)) {
      reasons.push(`Changed ${path}. Only ${target} and its test may change.`);
    }
    for (const [name, pattern] of banned) {
      if (added.some((line) => pattern.test(line))) {
        reasons.push(`Added ${name} in ${path}.`);
      }
    }
    const count = (lines: string[]) =>
      lines.filter((line) => declaresTest.test(line)).length;
    if (isTest(path) && count(removed) > count(added)) {
      reasons.push(`Removed a test in ${path}.`);
    }
  }
  if (changed > maxChangedLines) {
    reasons.push(`Changed ${changed} lines. The limit is ${maxChangedLines}.`);
  }
  return reasons;
}
