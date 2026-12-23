"use client";

import { ExternalLinkIcon } from "lucide-react";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useGitHub } from "../client";
import type { GitHubConnection } from "../contract";
import { ConnectDialog } from "./connect-dialog";
import { DisconnectDialog } from "./disconnect-dialog";
import { InstallationRow } from "./installation-row";
import { LogoTile } from "./logo-tile";

function stateOf({ app, installations }: GitHubConnection) {
  if (!app) return "Not connected";
  if (!installations.length) return "One step left: choose the repos";
  return "Connected";
}

/** Connect GitHub, choose its repos, or take the access away. */
export function GitHubCard({ hasFailed }: { hasFailed: boolean }) {
  const { data, error, isPending } = useGitHub();
  const [dialog, setDialog] = useState<"connect" | "disconnect" | null>(null);
  if (isPending) return <Skeleton className="h-28 rounded-3xl" />;

  const app = data?.app;
  const problem =
    error?.message ??
    data?.problem ??
    (hasFailed && !app && "GitHub was not connected. Try again.");

  return (
    <section
      aria-labelledby="github-name"
      className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-4"
    >
      <div className="flex flex-wrap items-center gap-3">
        <LogoTile name="github" />
        <div className="min-w-40 flex-1">
          <h3 id="github-name" className="text-body-medium text-text-primary">
            GitHub
          </h3>
          <p
            aria-live="polite"
            className="text-body-2-regular text-text-secondary"
          >
            {data && stateOf(data)}
          </p>
        </div>
        {data && !app && (
          <Button onClick={() => setDialog("connect")}>Connect</Button>
        )}
        {app && (
          <>
            <Button variant="outline" onClick={() => setDialog("disconnect")}>
              Disconnect
            </Button>
            {!data.problem && !data.installations.length && (
              <a href={app.installUrl} className={buttonVariants()}>
                Choose repos
                <ExternalLinkIcon />
              </a>
            )}
          </>
        )}
      </div>
      {!app && (
        <p className="text-body-2-regular text-text-secondary">
          Pick repos from a list, see their pull requests, write issues, and let
          the night crew push branches and open PRs. Moku never merges.
        </p>
      )}
      {data && data.installations.length > 0 && (
        <ul className="flex flex-col border-separator-border border-t">
          {data.installations.map((item) => (
            <InstallationRow key={item.id} installation={item} />
          ))}
        </ul>
      )}
      {problem && (
        <p role="alert" className="text-body-2-regular text-text-error-primary">
          {problem}
        </p>
      )}
      <ConnectDialog
        isOpen={dialog === "connect"}
        onClose={() => setDialog(null)}
      />
      {app && (
        <DisconnectDialog
          app={app}
          isOpen={dialog === "disconnect"}
          onClose={() => setDialog(null)}
        />
      )}
    </section>
  );
}
