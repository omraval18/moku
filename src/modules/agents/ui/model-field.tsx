"use client";

import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useModels } from "@/modules/accounts/client";
import { nightProvider } from "@/modules/accounts/contract";

const automatic = "auto";

export function ModelField({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (model: string | null) => void;
}) {
  const { data: all = [] } = useModels();
  const models = all.filter(({ provider }) => provider === nightProvider);
  const name = models.find(({ id }) => id === value)?.name ?? value;
  return (
    <Field>
      <FieldLabel htmlFor="agent-model">Model</FieldLabel>
      <Select
        value={value ?? automatic}
        onValueChange={(id) => onChange(id === automatic ? null : id)}
      >
        <SelectTrigger id="agent-model" className="w-full">
          <SelectValue>{name ?? "Same as the conversation"}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={automatic}>Same as the conversation</SelectItem>
          {models.map((model) => (
            <SelectItem key={model.id} value={model.id}>
              {model.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}
