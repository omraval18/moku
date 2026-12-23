"use client";

import { CopyIcon, ExternalLinkIcon, LoaderCircleIcon } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { useCancelConnect } from "../client";
import type { DeviceLogin } from "../contract";

export function DeviceCode({
  login,
  onShow,
  onCancel,
}: {
  login?: DeviceLogin;
  onShow: () => void;
  onCancel: () => void;
}) {
  const cancel = useCancelConnect();
  const copy = (code: string) =>
    navigator.clipboard.writeText(code).then(
      () => toast.success("Code copied"),
      () => toast.error("Could not copy. Select the code instead."),
    );

  return (
    <div className="flex flex-col gap-3">
      {login && (
        <>
          <p className="text-body-2-regular text-text-secondary">
            Open the sign-in page and enter this code.
          </p>
          <div className="flex items-center justify-center gap-2 rounded-xl bg-background-secondary-default p-3">
            <code className="select-all font-mono text-title-2-medium">
              {login.code}
            </code>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Copy code"
              onClick={() => copy(login.code)}
            >
              <CopyIcon />
            </Button>
          </div>
          <a
            href={login.url}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants()}
          >
            Open sign-in page
            <ExternalLinkIcon />
          </a>
        </>
      )}
      <div className="flex items-center gap-2">
        <LoaderCircleIcon className="size-4 animate-spin motion-reduce:animate-none" />
        <p className="flex-1 text-body-2-regular text-text-secondary">
          Waiting…
        </p>
        {!login && (
          <Button variant="outline" size="sm" onClick={onShow}>
            Show code
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          disabled={cancel.isPending}
          onClick={() => {
            onCancel();
            cancel.mutate("chatgpt");
          }}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}
