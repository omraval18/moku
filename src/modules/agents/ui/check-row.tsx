import type { ReactNode } from "react";
import { Checkbox } from "@/components/ui/checkbox";

export function CheckRow({
  title,
  description,
  media,
  isChecked,
  onChange,
}: {
  title: string;
  description: string;
  media?: ReactNode;
  isChecked: boolean;
  onChange: (isChecked: boolean) => void;
}) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the checkbox is inside
    <label className="flex cursor-pointer items-center gap-3 rounded-xl p-2 transition-colors duration-150 hover:bg-background-tertiary-default/50">
      {media}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-body-medium">{title}</span>
        <span className="block text-body-2-regular text-text-secondary">
          {description}
        </span>
      </span>
      <Checkbox checked={isChecked} onCheckedChange={onChange} />
    </label>
  );
}
