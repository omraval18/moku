"use client";

import { FieldLegend, FieldSet } from "@/components/ui/field";
import { useSkills } from "../client";
import { CheckRow } from "./check-row";

export function SkillsField({
  value,
  onChange,
}: {
  value: string[];
  onChange: (skillIds: string[]) => void;
}) {
  const { data: skills = [] } = useSkills();
  return (
    <FieldSet>
      <FieldLegend variant="label">Skills</FieldLegend>
      {!skills.length && (
        <p className="text-body-2-regular text-text-secondary">
          Add a skill on the Agents page first.
        </p>
      )}
      <div className="flex flex-col gap-1">
        {skills.map(({ id, name, description }) => (
          <CheckRow
            key={id}
            title={name}
            description={description}
            isChecked={value.includes(id)}
            onChange={(isChecked) =>
              onChange(
                isChecked
                  ? [...value, id]
                  : value.filter((item) => item !== id),
              )
            }
          />
        ))}
      </div>
    </FieldSet>
  );
}
