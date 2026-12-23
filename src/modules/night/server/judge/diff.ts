export type FileDiff = { path: string; added: string[]; removed: string[] };

/** `a/<p> b/<p>` without renames. Quoted names stay whole and match nothing. */
function pathOf(names: string) {
  const length = (names.length - 5) / 2;
  const path = names.slice(2, 2 + length);
  return names === `a/${path} b/${path}` ? path : names;
}

export function parseDiff(diff: string): FileDiff[] {
  const files: FileDiff[] = [];
  let inHunk = false;
  for (const line of diff.split("\n")) {
    const file = files.at(-1);
    if (line.startsWith("diff --git ")) {
      files.push({ path: pathOf(line.slice(11)), added: [], removed: [] });
      inHunk = false;
    } else if (line.startsWith("@@")) {
      inHunk = true;
    } else if (inHunk && line.startsWith("+")) {
      file?.added.push(line.slice(1));
    } else if (inHunk && line.startsWith("-")) {
      file?.removed.push(line.slice(1));
    }
  }
  return files;
}
