import path from "node:path";
import type { SonarIssue } from "../../contract";

const testName = /^test_|[._-](test|spec)$/;
const testFolder = /^(__tests__|tests?|spec)$/;

function parts(file: string) {
  const { dir, name } = path.posix.parse(file);
  const folders = dir.split("/").filter((folder) => folder !== "src");
  const inTestFolder = folders.some((folder) => testFolder.test(folder));
  return {
    stem: name.replace(testName, ""),
    dir: folders.filter((folder) => !testFolder.test(folder)).join("/"),
    isTest: inTestFolder || testName.test(name),
  };
}

export const isTestFile = (file: string) => parts(file).isTest;

/** A test beside the file, in a `__tests__` folder, or in a mirrored tree. */
export function hasTest(file: string, files: string[]) {
  const target = parts(file);
  return files.some((other) => {
    const test = parts(other);
    if (!test.isTest || test.stem !== target.stem) return false;
    return test.dir === target.dir || `/${target.dir}`.endsWith(`/${test.dir}`);
  });
}

const sensitiveWord =
  /^(o?auth\d*|authn|authz|authenticat\w*|authoriz\w*|log(in|out)|sign(in|up)|passw(or)?ds?|credentials?|secrets?|tokens?|sessions?|jwt|apikeys?|payments?|billing|checkout|stripe|paypal|invoices?|crypto?|cryptograph\w*|cipher|(en|de)crypt\w*)$/;

const secretMessage = /password|secret|credential|api.?key|private key/i;

/** Login, payment, encryption and secrets are left to a person. */
export function isSensitive(issue: SonarIssue) {
  const words = issue.file
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z0-9]+/);
  // Pairs catch `sign-in`, `api_key` and `OAuth`.
  const pairs = words.slice(1).map((word, index) => words[index] + word);
  return (
    [...words, ...pairs].some((word) => sensitiveWord.test(word)) ||
    issue.rule.startsWith("secrets:") ||
    (issue.type === "VULNERABILITY" && secretMessage.test(issue.message))
  );
}
