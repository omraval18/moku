"use client";

import { ExternalLinkIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useChangeSonar } from "../client";
import { connectSonarSchema } from "../contract";

export function ConnectDialog({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Connect SonarQube Cloud</DialogTitle>
          <DialogDescription>
            You do this once, for everybody on this Moku. It then sends each
            project's code to SonarQube Cloud to find issues. Private repos stay
            private there.
          </DialogDescription>
        </DialogHeader>
        <ConnectForm onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
}

function ConnectForm({ onClose }: { onClose: () => void }) {
  const [token, setToken] = useState("");
  const connect = useChangeSonar();
  const check = connectSonarSchema.safeParse({ token });
  const error =
    (token && check.error?.issues[0].message) || connect.error?.message;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!check.success || connect.isPending) return;
        connect.mutate(
          { method: "PUT", json: check.data },
          {
            onSuccess: (connection) => {
              onClose();
              toast.success("SonarQube is connected", {
                description: `Moku scans your projects in ${connection?.organization?.name}.`,
              });
            },
          },
        );
      }}
      className="contents"
    >
      <a
        href="https://sonarcloud.io/account/security"
        target="_blank"
        rel="noreferrer"
        className={buttonVariants({ variant: "outline" })}
      >
        Create a token on SonarQube
        <ExternalLinkIcon />
      </a>
      <Field data-invalid={Boolean(error)}>
        <FieldLabel htmlFor="sonar-token">Token</FieldLabel>
        <Input
          id="sonar-token"
          type="password"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={Boolean(error)}
          aria-describedby="sonar-token-note"
          value={token}
          onChange={(event) => {
            setToken(event.target.value);
            connect.reset();
          }}
        />
        {error ? (
          <FieldError id="sonar-token-note">{error}</FieldError>
        ) : (
          <FieldDescription id="sonar-token-note">
            Sign in there with GitHub, name the token and paste it here. It
            stays on your Moku server.
          </FieldDescription>
        )}
      </Field>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={!check.success || connect.isPending}>
          {connect.isPending ? "Checking…" : "Connect"}
        </Button>
      </DialogFooter>
    </form>
  );
}
