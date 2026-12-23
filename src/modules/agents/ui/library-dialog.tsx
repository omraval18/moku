"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LibraryPreviewStep } from "./library-preview";
import { LibrarySearchStep } from "./library-search";

/** Adds a skill from skills.sh: find one, look at it, take a copy. */
export function LibraryDialog({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const [id, setId] = useState<string>();
  const close = () => {
    setId(undefined);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={close}>
      <DialogContent className="grid max-h-[calc(100svh-2rem)] grid-rows-[auto_minmax(0,1fr)] sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Add from skills.sh</DialogTitle>
          <DialogDescription>
            Anyone can publish there. Moku saves a copy, so later changes don't
            reach your agents.
          </DialogDescription>
        </DialogHeader>
        {id ? (
          <LibraryPreviewStep
            id={id}
            onBack={() => setId(undefined)}
            onAdded={(name) => {
              close();
              toast.success(`${name} added`, {
                description: "Open an agent and tick the skill to use it.",
              });
            }}
          />
        ) : (
          <LibrarySearchStep
            value={search}
            onChange={setSearch}
            onPick={setId}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
