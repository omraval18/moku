import { useState } from "react";
import {
  ScrollFade,
  useScrollFade,
} from "@/components/foundations/scroll-fade/scroll-fade";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Scan } from "../contract";
import { fixRequest } from "../fix-request";
import { IssueRow } from "./issue-row";

/** More than this is hard to review in one pull request. */
const maxPicked = 10;

type Props = {
  scan: Extract<Scan, { state: "ready" }>;
  /** The number of the pull request, when it is about one. */
  pull?: number;
  isOpen: boolean;
  onClose: () => void;
  onFix: (request: string) => void;
};

/** Pick issues and hand them to the crew. */
export function IssuesDialog({ isOpen, onClose, ...props }: Props) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="grid max-h-[calc(100svh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {props.pull
              ? `New issues in pull request #${props.pull}`
              : "SonarQube issues"}
          </DialogTitle>
          <DialogDescription>
            Pick up to {maxPicked}. The crew fixes and reviews them, and you{" "}
            {props.pull ? "update" : "open"} the pull request.
          </DialogDescription>
        </DialogHeader>
        <Picker {...props} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
}

function Picker({ scan, pull, onClose, onFix }: Omit<Props, "isOpen">) {
  const { issues, total, url } = scan;
  // What a new scan no longer finds is not picked any more either.
  const [keys, setKeys] = useState<string[]>([]);
  const picked = issues.filter(({ key }) => keys.includes(key));
  const isFull = picked.length >= maxPicked;
  const fade = useScrollFade();

  return (
    <>
      <div className="relative min-h-0">
        <ul
          onScroll={fade.onScroll}
          className="-mx-2 max-h-[min(28rem,55svh)] overflow-y-auto overscroll-contain [scrollbar-width:thin]"
        >
          {issues.map((issue) => {
            const isPicked = keys.includes(issue.key);
            return (
              <IssueRow
                key={issue.key}
                issue={issue}
                isPicked={isPicked}
                isDisabled={isFull && !isPicked}
                onPick={(pick) =>
                  setKeys(
                    pick
                      ? [...keys, issue.key]
                      : keys.filter((key) => key !== issue.key),
                  )
                }
              />
            );
          })}
        </ul>
        <ScrollFade progress={fade.progress} surfaceClassName="from-popover" />
      </div>
      <DialogFooter className="items-center sm:justify-between">
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="rounded-sm text-body-2-regular text-text-secondary underline underline-offset-2 outline-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-ring"
        >
          {total > issues.length
            ? `See all ${total.toLocaleString()} on SonarQube`
            : "See them on SonarQube"}
        </a>
        <Button
          disabled={!picked.length}
          onClick={() => {
            onFix(fixRequest(picked, pull));
            onClose();
          }}
        >
          {picked.length > 1 ? `Fix ${picked.length} issues` : "Fix issue"}
        </Button>
      </DialogFooter>
    </>
  );
}
