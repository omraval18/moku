"use client";

import { useSearchParams } from "next/navigation";
import { GitHubCard } from "@/modules/github/ui";
import { SonarCard } from "@/modules/sonar/ui";
import { ComingSoon } from "./coming-soon";
import { Screen } from "./screen";

export function SettingsScreen() {
  const hasFailed = useSearchParams().get("failed") === "github";
  return (
    <Screen
      title={<h1 className="text-body-medium text-text-primary">Settings</h1>}
    >
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 [scrollbar-width:thin]">
        <div className="mx-auto flex max-w-188 flex-col gap-6 pt-2">
          <div>
            <h2 className="text-headline-semibold">Connections</h2>
            <p className="text-body-2-regular text-text-secondary">
              The services Moku works with. Everyone with an account here shares
              them.
            </p>
          </div>
          <GitHubCard hasFailed={hasFailed} />
          <SonarCard />
          <ComingSoon />
        </div>
      </div>
    </Screen>
  );
}
