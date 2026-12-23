import { Button } from "@/components/ui/button";
import { ApiError } from "@/shared/api/client";
import { Character } from "@/shared/ui/character";

export function ReplyError({
  error,
  onRetry,
}: {
  error: Error;
  onRetry: () => void;
}) {
  const needsSetup =
    error instanceof ApiError && error.code === "model_not_configured";
  return (
    <div
      role="alert"
      className="flex items-center gap-3 rounded-2xl border border-separator-border bg-background-tertiary-default/40 p-3"
    >
      <Character name={needsSetup ? "nap" : "oops"} className="size-9" />
      <div className="min-w-0 flex-1">
        <p className="text-body-medium text-text-primary">
          {needsSetup
            ? "Moku needs a model to reply"
            : "The reply didn't finish"}
        </p>
        <p className="wrap-anywhere text-body-regular text-text-secondary">
          {error.message}
        </p>
      </div>
      <Button variant="outline" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
