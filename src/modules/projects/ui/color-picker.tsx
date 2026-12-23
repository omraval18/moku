"use client";

import { Field, FieldLabel } from "@/components/ui/field";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { projectColors } from "../contract";
import { ProjectTile } from "./project-tile";

export function ColorPicker({
  name,
  value,
  onChange,
}: {
  /** Its first letter is on the tiles. */
  name: string;
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <Field>
      <FieldLabel id="project-color">Color</FieldLabel>
      <ToggleGroup
        aria-labelledby="project-color"
        value={[value]}
        // Pressing the current color again would leave none.
        onValueChange={([color]) => color && onChange(color)}
        className="flex w-full flex-wrap gap-1.5"
      >
        {projectColors.map((color) => (
          <ToggleGroupItem
            key={color}
            value={color}
            aria-label={color}
            className="h-auto cursor-pointer rounded-xl p-1 aria-pressed:ring-2 aria-pressed:ring-primary"
          >
            <ProjectTile project={{ name, avatar: color }} className="size-9" />
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </Field>
  );
}
