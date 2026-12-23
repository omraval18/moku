"use client";

import { Button } from "@/components/ui/button";
import { cx } from "@/utils/cx";
import { useConnect, useSignOut } from "../client";
import type { Account } from "../contract";
import { DeviceCode } from "./device-code";
import { planNames } from "./names";

const stateNames: Record<Account["status"], string> = {
  unavailable: "Not available",
  signed_out: "Not connected",
  pending: "Waiting for you",
  connected: "Connected",
};

export function AccountRow({ account }: { account: Account }) {
  const { provider, status, label } = account;
  const connect = useConnect();
  const signOut = useSignOut();
  const isChatgpt = provider === "chatgpt";
  const hint =
    !isChatgpt && status === "connected"
      ? "To sign out, run `claude auth logout`."
      : account.hint;
  const error = connect.error ?? signOut.error;

  return (
    <li className="flex flex-col gap-2 rounded-2xl border border-border-button-default bg-background-primary-default p-3">
      <div className="flex min-h-8 items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-body-medium">{planNames[provider]}</p>
          <p
            aria-live="polite"
            className={cx(
              "text-body-2-regular",
              status === "connected"
                ? "text-text-primary"
                : "text-text-secondary",
            )}
          >
            {stateNames[status]}
            {label && ` · ${label}`}
          </p>
        </div>
        {isChatgpt && status === "signed_out" && (
          <Button
            disabled={connect.isPending}
            onClick={() => connect.mutate(provider)}
          >
            {connect.isPending ? "Connecting…" : "Connect"}
          </Button>
        )}
        {isChatgpt && status === "connected" && (
          <Button
            variant="outline"
            disabled={signOut.isPending}
            onClick={() => {
              connect.reset();
              signOut.mutate(provider);
            }}
          >
            {signOut.isPending ? "Signing out…" : "Sign out"}
          </Button>
        )}
      </div>
      {status === "pending" && (
        <DeviceCode
          login={connect.data}
          // Asking again returns the sign-in that is already waiting.
          onShow={() => connect.mutate(provider)}
          onCancel={() => connect.reset()}
        />
      )}
      {hint && <Hint text={hint} />}
      {error && (
        <p role="alert" className="text-body-2-regular text-text-error-primary">
          {error.message}
        </p>
      )}
    </li>
  );
}

/** Text in backticks is a command to type. */
function Hint({ text }: { text: string }) {
  return (
    <p className="text-body-2-regular text-text-secondary">
      {text.split("`").map((part, index) =>
        index % 2 ? (
          <code
            // biome-ignore lint/suspicious/noArrayIndexKey: the parts never move
            key={index}
            className="rounded-sm bg-background-secondary-default px-1 font-mono"
          >
            {part}
          </code>
        ) : (
          part
        ),
      )}
    </p>
  );
}
