"use client";

import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useDisconnectGitHub } from "../client";
import type { GitHubConnection } from "../contract";

export function DisconnectDialog({
  app,
  isOpen,
  onClose,
}: {
  app: NonNullable<GitHubConnection["app"]>;
  isOpen: boolean;
  onClose: () => void;
}) {
  const disconnect = useDisconnectGitHub();
  const run = () =>
    disconnect.mutate(undefined, {
      onSuccess: () => {
        onClose();
        toast.success("GitHub is disconnected", {
          description: `${app.name} has no access any more. Delete the empty app on GitHub if you like.`,
          action: {
            label: "Open",
            onClick: () => window.open(app.url, "_blank", "noreferrer"),
          },
        });
      },
      onError: (error) =>
        toast.error("Couldn't disconnect", { description: error.message }),
    });

  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Disconnect GitHub?</AlertDialogTitle>
          <AlertDialogDescription>
            Moku loses access to every repo, and a running night can't open pull
            requests. Projects, branches and PRs stay.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={disconnect.isPending}
            onClick={run}
          >
            {disconnect.isPending ? "Disconnecting…" : "Disconnect"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
