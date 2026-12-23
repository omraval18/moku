"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export function RenameDialog({
  isOpen,
  onOpenChange,
  title,
  onRename,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  title: string;
  onRename: (title: string) => void;
}) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Rename task</DialogTitle>
        </DialogHeader>
        <RenameForm
          title={title}
          onSubmit={(next) => {
            onOpenChange(false);
            if (next !== title) onRename(next);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

function RenameForm({
  title,
  onSubmit,
}: {
  title: string;
  onSubmit: (title: string) => void;
}) {
  const [value, setValue] = useState(title);
  const next = value.trim();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (next) onSubmit(next);
      }}
      className="contents"
    >
      <Input
        aria-label="Task name"
        maxLength={120}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onFocus={(event) => event.target.select()}
      />
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={!next}>
          Rename
        </Button>
      </DialogFooter>
    </form>
  );
}
