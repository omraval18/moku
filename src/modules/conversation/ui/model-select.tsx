"use client";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useChatModel } from "../client";
import { chatModels } from "../contract";

export function ModelSelect() {
  const [model, setModel] = useChatModel();
  const name = chatModels.find(({ id }) => id === model)?.name;
  return (
    <Select value={model} onValueChange={(id) => id && setModel(id)}>
      <SelectTrigger aria-label="Model" className="min-w-0 rounded-full">
        <SelectValue>
          <span className="truncate">{name}</span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        align="start"
        side="top"
        alignItemWithTrigger={false}
        className="w-auto"
      >
        <SelectGroup>
          {chatModels.map(({ id, name }) => (
            <SelectItem key={id} value={id}>
              {name}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
