import { posix } from "node:path";

const testFolders = ["__tests__", "tests", "test", "spec"];
const code = /\.(?:[cm]?[jt]sx?|py|go|java|kt|rb|cs|php)$/;

function parts(path: string) {
  const name = posix.basename(path).replace(/\.\w+$/, "");
  const stem = name.replace(/[._-](test|spec)$|^test_|(?<=[a-z])Test$/, "");
  const folders = posix.dirname(path).split("/");
  return {
    stem,
    marked: stem !== name || folders.some((f) => testFolders.includes(f)),
    folder: folders
      .filter((f) => ![...testFolders, "src", "."].includes(f))
      .join("/"),
  };
}

export const isTest = (path: string) => code.test(path) && parts(path).marked;

/** The target, or a test that carries its name, beside it or in a test tree. */
export function isAllowed(path: string, target: string) {
  if (path === target) return true;
  if (!isTest(path)) return false;
  const test = parts(path);
  const source = parts(target);
  return (
    test.stem === source.stem &&
    (test.folder === source.folder || test.folder === "")
  );
}
