import { cx } from "@/utils/cx";
import type { FileChange } from "../contract";

const tones: Record<string, string> = {
  "+": "bg-status-lime-background/50 text-status-lime-text",
  "-": "bg-status-rose-background/50 text-status-rose-text",
  "@": "text-text-tertiary",
};

/** Changed lines. Long ones scroll sideways, as in an editor. */
export function Diff({ patch }: { patch: string }) {
  if (!patch) {
    return (
      <p className="px-3 py-2 text-body-2-regular text-text-secondary">
        No text to show, for example an image or an empty file.
      </p>
    );
  }
  return (
    <pre
      // biome-ignore lint/a11y/noNoninteractiveTabindex: scrolls with the keyboard
      tabIndex={0}
      dir="ltr"
      className="max-h-80 overflow-auto py-2 font-mono text-[12px] leading-5 outline-none [scrollbar-width:thin] focus-visible:ring-2 focus-visible:ring-ring"
    >
      <code className="block w-max min-w-full">
        {patch.split("\n").map((line, index) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: lines never move
            key={index}
            className={cx("block px-3", tones[line[0]])}
          >
            {line || " "}
          </span>
        ))}
      </code>
    </pre>
  );
}

export function LineCount({
  files,
  className,
}: {
  files: Pick<FileChange, "added" | "removed">[];
  className?: string;
}) {
  const sum = (of: "added" | "removed") =>
    files.reduce((total, file) => total + file[of], 0);
  return (
    <span
      className={cx("shrink-0 text-caption-1-medium tabular-nums", className)}
    >
      <span className="text-status-lime-text">
        <span className="sr-only">Added </span>+{sum("added")}
      </span>{" "}
      <span className="text-status-rose-text">
        <span className="sr-only">Removed </span>−{sum("removed")}
      </span>
    </span>
  );
}
