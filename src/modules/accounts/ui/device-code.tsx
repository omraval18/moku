"use client";

import { CopyIcon, ExternalLinkIcon, LoaderCircleIcon } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { useCancelConnect } from "../client";
import type { DeviceLogin, Provider } from "../contract";

export function DeviceCode({
  provider,
  login,
  onShow,
  onCancel,
}: {
  provider: Provider;
  login?: DeviceLogin;
  onShow: () => void;
  onCancel: () => void;
}) {
  const cancel = useCancelConnect();
  return (
    <div className="flex flex-col gap-3">
      {login && (
        <>
          <p className="text-body-2-regular text-text-secondary">
            {login.code
              ? "Open the sign-in page and enter this code."
              : "Open the sign-in page and log in. Come back here afterwards."}
          </p>
          {login.code && <Code value={login.code} />}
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
            Show page
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          disabled={cancel.isPending}
          onClick={() => {
            onCancel();
            cancel.mutate(provider);
          }}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}

function Code({ value }: { value: string }) {
  const copy = () =>
    navigator.clipboard.writeText(value).then(
      () => toast.success("Code copied"),
      () => toast.error("Could not copy. Select the code instead."),
    );
  return (
    <div className="flex items-center justify-center gap-2 rounded-xl bg-background-secondary-default p-3">
      <code className="select-all font-mono text-title-2-medium">{value}</code>
      <Button variant="ghost" size="icon" aria-label="Copy code" onClick={copy}>
        <CopyIcon />
      </Button>
    </div>
  );
}
