import { ArrowLeftIcon, ExternalLinkIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { cx } from "@/utils/cx";
import { useAddFromLibrary, useLibraryPreview } from "../client/library";
import { type LibraryPreview, libraryUrl } from "../library";

type Props = {
  id: string;
  onBack: () => void;
  onAdded: (name: string) => void;
};

export function LibraryPreviewStep({ id, onBack, onAdded }: Props) {
  const preview = useLibraryPreview(id);
  const add = useAddFromLibrary();
  const [isTrusted, setIsTrusted] = useState(false);
  const skill = preview.data;
  const isRisky = skill?.ratings.some(({ risk }) => isHigh(risk));
  const error = preview.error ?? add.error;

  return (
    <div className="flex min-h-0 flex-col gap-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" aria-label="Back" onClick={onBack}>
          <ArrowLeftIcon className="rtl:-scale-x-100" />
        </Button>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-headline-semibold">
            {skill?.name ?? id.split("/")[2]}
          </h3>
          <a
            href={`${libraryUrl}/${id}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex max-w-full items-center gap-1 text-body-2-regular text-text-secondary hover:underline"
          >
            <span className="truncate">{id}</span>
            <ExternalLinkIcon className="size-3 shrink-0" aria-hidden />
          </a>
        </div>
      </div>
      {preview.isPending && <Skeleton className="h-64 rounded-2xl" />}
      {skill && <Details skill={skill} />}
      {error && (
        <p role="alert" className="text-body-2-regular text-text-error-primary">
          {error.message}
        </p>
      )}
      {skill && (
        <div className="flex flex-wrap items-center gap-3">
          {isRisky && (
            // biome-ignore lint/a11y/noLabelWithoutControl: the checkbox is inside
            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-body-2-regular">
              <Checkbox checked={isTrusted} onCheckedChange={setIsTrusted} />I
              read it and trust its author
            </label>
          )}
          <Button
            className="ms-auto"
            disabled={add.isPending || (isRisky && !isTrusted)}
            onClick={() =>
              add.mutate(
                { id, hash: skill.hash },
                { onSuccess: ({ name }) => onAdded(name) },
              )
            }
          >
            {add.isPending ? "Adding…" : "Add skill"}
          </Button>
        </div>
      )}
    </div>
  );
}

const isHigh = (risk: string) => risk === "high" || risk === "critical";

function Details({ skill }: { skill: LibraryPreview }) {
  const { ratings, files, skipped } = skill;
  return (
    <>
      <p className="text-body-2-regular text-text-secondary">
        Security checks:{" "}
        {ratings.length
          ? ratings.map(({ by, risk }, index) => (
              <span key={by}>
                {index > 0 && ", "}
                {by}{" "}
                <span
                  className={cx(
                    "text-body-2-medium text-text-primary",
                    isHigh(risk) && "text-text-error-primary",
                  )}
                >
                  {risk === "safe" ? "safe" : `${risk} risk`}
                </span>
              </span>
            ))
          : "none found"}
      </p>
      <pre className="max-h-72 min-h-24 overflow-y-auto whitespace-pre-wrap rounded-2xl border border-border-button-default p-3 font-mono text-body-2-regular wrap-anywhere [scrollbar-width:thin]">
        {skill.description && `${skill.description}\n\n`}
        {skill.content}
      </pre>
      {files.length > 0 && (
        <FileList title={countOf(files, "linked file")} paths={files} />
      )}
      {skipped.length > 0 && (
        <FileList
          title={`${countOf(skipped, "script or other file", "scripts and other files")} left out. Parts that need them won't work.`}
          paths={skipped}
        />
      )}
    </>
  );
}

const countOf = (list: string[], one: string, many = `${one}s`) =>
  `${list.length} ${list.length === 1 ? one : many}`;

const FileList = ({ title, paths }: { title: string; paths: string[] }) => (
  <details className="text-body-2-regular text-text-secondary">
    <summary className="cursor-pointer">{title}</summary>
    <ul className="max-h-28 overflow-y-auto ps-4 pt-1 wrap-anywhere">
      {paths.map((path) => (
        <li key={path}>{path}</li>
      ))}
    </ul>
  </details>
);
