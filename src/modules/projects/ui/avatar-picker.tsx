"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Character, characters } from "@/shared/ui/character";

export function AvatarPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (avatar: string) => void;
}) {
  return (
    <ToggleGroup
      aria-label="Character"
      value={[value]}
      // Pressing the current character again would leave none.
      onValueChange={([avatar]) => avatar && onChange(avatar)}
      className="grid w-full grid-cols-6 gap-1"
    >
      {characters.map((name) => (
        <ToggleGroupItem
          key={name}
          value={name}
          aria-label={name}
          className="h-auto cursor-pointer p-1.5 aria-pressed:ring-2 aria-pressed:ring-primary"
        >
          <Character name={name} className="size-10" />
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
