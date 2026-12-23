"use client";

import {
  ChevronDownIcon,
  GitPullRequestArrowIcon,
  GitPullRequestDraftIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useChanges, usePublishChanges } from "../client";
import type { FileChange } from "../contract";
import { Diff, LineCount } from "./diff";

/** What the crew changed in this conversation, and the way to GitHub. */
export function ChangesBar({
  taskId,
  isBusy,
  checkOf,
  review,
}: {
  taskId: string;
  /** The crew may still change more. */
  isBusy: boolean;
  /** Shows how the pull request did, once GitHub has the newest of it. */
  checkOf: (pull: number) => ReactNode;
  /** What to do with the review of someone else's pull request. */
  review: ReactNode;
}) {
  const { data: changes } = useChanges(taskId);
  const publish = usePublishChanges(taskId);
  if (!changes?.files.length) return null;
  const { files, pull, isPushed, isReview } = changes;

  const send = () =>
    publish.mutate(undefined, {
      onSuccess: ({ pull }) =>
        toast.success(`Pull request #${pull?.number} is on GitHub`, {
          description: "It is a draft. You decide when to merge.",
          action: pull && {
            label: "Open",
            onClick: () => window.open(pull.url, "_blank", "noreferrer"),
          },
        }),
      onError: ({ message }) =>
        toast.error("The pull request is not on GitHub", {
          description: message,
        }),
    });

  return (
    <Collapsible className="mx-3 mb-2 overflow-hidden rounded-2xl border border-separator-border bg-background-secondary-default">
      <div className="flex items-center gap-2 p-1.5">
        <CollapsibleTrigger className="group flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-xl px-2.5 py-1.5 text-start text-body-2-medium text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span className="truncate">
            {files.length === 1 ? "1 file" : `${files.length} files`} changed
          </span>
          <LineCount files={files} />
          <ChevronDownIcon className="size-4 shrink-0 text-text-secondary transition-transform duration-150 group-data-panel-open:rotate-180 motion-reduce:transition-none" />
        </CollapsibleTrigger>
        {pull && (
          <a
            href={pull.url}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: "ghost" })}
          >
            <GitPullRequestDraftIcon />
            <span className="sr-only">Pull request </span>#{pull.number}
          </a>
        )}
        {isReview && review}
        {!(pull && isPushed) && (
          <Button disabled={isBusy || publish.isPending} onClick={send}>
            {!pull && <GitPullRequestArrowIcon />}
            {publish.isPending
              ? "Sending…"
              : pull
                ? "Update"
                : "Open pull request"}
          </Button>
        )}
      </div>
      {pull && isPushed && checkOf(pull.number)}
      <CollapsibleContent className="max-h-96 overflow-y-auto border-separator-border border-t [scrollbar-width:thin]">
        {files.map((file) => (
          <FileRow key={file.path} file={file} isOnly={files.length === 1} />
        ))}
      </CollapsibleContent>
    </Collapsible>
  );
}

function FileRow({ file, isOnly }: { file: FileChange; isOnly: boolean }) {
  return (
    <Collapsible
      defaultOpen={isOnly}
      className="border-separator-border not-first:border-t"
    >
      <CollapsibleTrigger className="group flex w-full cursor-pointer items-center gap-2 px-4 py-2 text-start outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
        <span
          dir="ltr"
          className="min-w-0 flex-1 truncate font-mono text-[12px] text-text-primary"
        >
          {file.path}
        </span>
        <LineCount files={[file]} />
        <ChevronDownIcon className="size-4 shrink-0 text-text-secondary transition-transform duration-150 group-data-panel-open:rotate-180 motion-reduce:transition-none" />
      </CollapsibleTrigger>
      <CollapsibleContent className="border-separator-border border-t">
        <Diff patch={file.patch} />
      </CollapsibleContent>
    </Collapsible>
  );
}
