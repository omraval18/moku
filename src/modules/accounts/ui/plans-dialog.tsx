"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccounts } from "../client";
import { AccountRow } from "./account-row";
import { CrewPicker } from "./crew-picker";

export function PlansDialog({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Plans</DialogTitle>
          <DialogDescription>
            Moku codes on your own ChatGPT and Claude subscriptions.
          </DialogDescription>
        </DialogHeader>
        <Plans />
      </DialogContent>
    </Dialog>
  );
}

function Plans() {
  const { data: accounts, error } = useAccounts();
  if (error) {
    return (
      <p role="alert" className="text-body-2-regular text-text-error-primary">
        {error.message}
      </p>
    );
  }
  if (!accounts) return <Skeleton className="h-40 rounded-2xl" />;
  return (
    <>
      <ul className="flex flex-col gap-2">
        {accounts.map((account) => (
          <AccountRow key={account.provider} account={account} />
        ))}
      </ul>
      <CrewPicker accounts={accounts} />
    </>
  );
}
