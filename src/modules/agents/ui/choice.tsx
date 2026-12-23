import type { ComponentProps, ReactNode } from "react";
import { cx } from "@/utils/cx";

/** A radio button that looks like what it picks. Arrow keys come for free. */
export function Choice({
  label,
  className,
  children,
  onPick,
  style,
  ...props
}: Omit<ComponentProps<"input">, "type" | "onChange"> & {
  label: string;
  onPick: () => void;
  children: ReactNode;
}) {
  return (
    <label
      title={label}
      style={style}
      className={cx(
        "cursor-pointer outline-2 outline-transparent outline-offset-2 transition-[scale,outline-color] duration-150 hover:scale-110",
        "has-checked:outline-foreground has-focus-visible:outline-ring motion-reduce:transition-none",
        className,
      )}
    >
      <input
        type="radio"
        aria-label={label}
        className="sr-only"
        onChange={onPick}
        {...props}
      />
      {children}
    </label>
  );
}
