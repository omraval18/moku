import { useId } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { setDesktopAlerts, useDesktopAlerts } from "../client";

/** Alerts outside the browser, for while Moku works in a background tab. */
export function DesktopAlertsRow() {
  const id = useId();
  const state = useDesktopAlerts();
  if (state === "unsupported") return null;
  return (
    <div className="flex shrink-0 items-center gap-2.5 border-separator-border border-t px-4 py-3 text-body-2-regular text-text-secondary">
      {state === "blocked" ? (
        "Your browser blocks alerts from this page. You can allow them in its site settings."
      ) : (
        <>
          <Checkbox
            id={id}
            checked={state === "on"}
            onCheckedChange={(isOn) => setDesktopAlerts(isOn)}
          />
          <label htmlFor={id}>Alert me when Moku is in the background</label>
        </>
      )}
    </div>
  );
}
