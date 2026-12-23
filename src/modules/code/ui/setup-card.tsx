"use client";

import {
  CircleAlertIcon,
  CircleCheckIcon,
  LoaderCircleIcon,
  RefreshCwIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { FactCard } from "@/shared/ui/fact-card";
import { cx } from "@/utils/cx";
import { useProjectCode, useRefreshCode } from "../client";
import type { CodeCheck, ReadyCode } from "../contract";

const checkNames: Record<CodeCheck, string> = {
  typecheck: "type check",
  test: "tests",
  build: "build",
};

/** Whether agents can read this project, and whether a night can work on it. */
export function SetupCard({
  projectId,
  children,
}: {
  projectId: string;
  /** More steps, from modules that work on the code. */
  children?: ReactNode;
}) {
  const { data: code, error } = useProjectCode(projectId);
  const refresh = useRefreshCode(projectId);
  const reason =
    error?.message ?? (code?.state === "failed" ? code.reason : null);

  return (
    <FactCard title="Project setup">
      <ul className="flex flex-col gap-2.5 py-3" aria-live="polite">
        {reason && (
          <Step state="stuck" title="No code yet">
            {reason}
          </Step>
        )}
        {!reason && code?.state !== "ready" && (
          <Step state="busy" title="Getting the code">
            This happens once. Agents can read it afterwards.
          </Step>
        )}
        {code?.state === "ready" && <ReadySteps code={code} />}
        {children}
      </ul>
      {(reason || code?.state === "ready") && (
        <Button
          variant="outline"
          className="mb-3 w-full"
          disabled={refresh.isPending}
          onClick={() => refresh.mutate()}
        >
          <RefreshCwIcon
            className={cx(refresh.isPending && "motion-safe:animate-spin")}
          />
          {reason ? "Try again" : "Get the newest code"}
        </Button>
      )}
    </FactCard>
  );
}

function ReadySteps({ code }: { code: ReadyCode }) {
  const canTest = code.checks.includes("test");
  const checks = code.checks.map((check) => checkNames[check]).join(", ");
  return (
    <>
      <Step state="done" title="Agents can read the code">
        {code.files.toLocaleString()} files from{" "}
        <span className="font-mono">
          {code.branch}@{code.commit.slice(0, 7)}
        </span>
        {code.stack.length > 0 && `. ${code.stack.join(", ")}`}
      </Step>
      <Step
        state={canTest ? "done" : "stuck"}
        title={canTest ? "Fixes can be checked" : "Fixes can't be checked"}
      >
        {canTest
          ? `At night Moku runs the ${checks}.`
          : "A night needs a package.json with a test script."}
      </Step>
    </>
  );
}

const icons = {
  done: [CircleCheckIcon, "text-status-lime-text"],
  stuck: [CircleAlertIcon, "text-status-orange-text"],
  busy: [LoaderCircleIcon, "text-text-secondary motion-safe:animate-spin"],
} as const;

export function Step({
  state,
  title,
  children,
}: {
  state: keyof typeof icons;
  title: string;
  children: ReactNode;
}) {
  const [Icon, look] = icons[state];
  return (
    <li className="flex gap-2.5">
      <Icon aria-hidden="true" className={cx("mt-px size-4 shrink-0", look)} />
      <span className="min-w-0">
        <span className="block text-body-2-medium text-text-primary">
          {title}
        </span>
        <span className="wrap-anywhere block text-body-2-regular text-text-secondary">
          {children}
        </span>
      </span>
    </li>
  );
}
