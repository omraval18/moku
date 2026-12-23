"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { LogoTile } from "@/modules/github/ui";
import { useChangeSonar, useSonar } from "../client";
import { ConnectDialog } from "./connect-dialog";

/** Connect SonarQube once. Moku sets up and scans the projects itself. */
export function SonarCard() {
  const { data, error, isPending } = useSonar();
  const change = useChangeSonar();
  const [isOpen, setIsOpen] = useState(false);
  if (isPending) return <Skeleton className="h-28 rounded-3xl" />;

  const organization = data?.organization;
  const isOwn = data?.source === "own";
  const problem = error?.message ?? change.error?.message;
  const disconnect = () =>
    change.mutate(
      { method: "DELETE" },
      {
        onSuccess: () =>
          toast.success("SonarQube is disconnected", {
            description: "Its projects stay there. You can delete the token.",
          }),
      },
    );

  return (
    <section
      aria-labelledby="sonar-name"
      className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-4"
    >
      <div className="flex flex-wrap items-center gap-3">
        <LogoTile name="sonar" />
        <div className="min-w-40 flex-1">
          <h3 id="sonar-name" className="text-body-medium text-text-primary">
            SonarQube Cloud
          </h3>
          <p
            aria-live="polite"
            className="text-body-2-regular text-text-secondary"
          >
            {isOwn
              ? `Connected to ${organization?.name}`
              : organization
                ? "Included with this Moku"
                : "Not connected"}
          </p>
        </div>
        {isOwn ? (
          <Button
            variant="outline"
            disabled={change.isPending}
            onClick={disconnect}
          >
            Disconnect
          </Button>
        ) : (
          <Button
            variant={organization ? "outline" : "default"}
            onClick={() => setIsOpen(true)}
          >
            {organization ? "Use my own" : "Connect"}
          </Button>
        )}
      </div>
      <p className="text-body-2-regular text-text-secondary">
        Finds the issues your agents fix. Moku creates a SonarQube project for
        each repo and scans it. You import nothing.
        {data?.source === "included" &&
          " Connect your own account to see the results on SonarQube and to use your own limits and rules."}
      </p>
      {isOwn && organization && data.organizations.length > 1 && (
        <Select
          value={organization.key}
          items={data.organizations.map(({ key, name }) => ({
            value: key,
            label: name,
          }))}
          onValueChange={(key) =>
            key &&
            change.mutate({ method: "PATCH", json: { organization: key } })
          }
        >
          <SelectTrigger aria-label="Organization for new scans">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {data.organizations.map(({ key, name }) => (
              <SelectItem key={key} value={key}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {problem && !isOpen && (
        <p role="alert" className="text-body-2-regular text-text-error-primary">
          {problem}
        </p>
      )}
      <ConnectDialog isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </section>
  );
}
