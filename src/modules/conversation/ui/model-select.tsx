"use client";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { planNames } from "@/modules/accounts/contract";
import { useChatModel } from "../client";

/** Offers only what the connected plans can run. */
export function ModelSelect() {
  const { models, model, error, setModel } = useChatModel();
  if (!models || !model) {
    const isLoading = !models && !error;
    return (
      <p className="truncate px-2 text-body-2-regular text-text-secondary">
        {isLoading ? "Loading models…" : "Connect a plan to chat"}
      </p>
    );
  }
  const plans = [...new Set(models.map(({ provider }) => provider))];
  return (
    <Select
      value={model}
      isItemEqualToValue={(a, b) => a.id === b.id && a.provider === b.provider}
      onValueChange={(next) => next && setModel(next)}
    >
      <SelectTrigger aria-label="Model" className="min-w-0 rounded-full">
        <SelectValue>
          <span className="truncate">{model.name}</span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        align="start"
        side="top"
        alignItemWithTrigger={false}
        className="max-h-80 w-auto"
      >
        {plans.map((plan) => (
          <SelectGroup key={plan}>
            <SelectLabel>{planNames[plan]}</SelectLabel>
            {models
              .filter(({ provider }) => provider === plan)
              .map((option) => (
                <SelectItem key={option.id} value={option}>
                  {option.name}
                </SelectItem>
              ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}
