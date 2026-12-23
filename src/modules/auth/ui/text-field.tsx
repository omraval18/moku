import { EyeIcon, EyeOffIcon } from "lucide-react";
import { type ComponentProps, useState } from "react";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { useReact } from "./reaction";

type Props = Omit<ComponentProps<"input">, "id" | "onChange"> & {
  name: string;
  label: string;
  hint?: string;
  error?: string;
  onChange: (value: string) => void;
};

export function TextField({ label, hint, error, onChange, ...input }: Props) {
  const react = useReact();
  const isSecret = input.type === "password";
  const [isShown, setIsShown] = useState(false);
  const { name } = input;
  const note = error ?? hint;
  const watch = (shown: boolean) =>
    react(isSecret ? (shown ? "peeking" : "hiding") : "reading");

  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <InputGroup className="h-11 rounded-xl">
        <InputGroupInput
          {...input}
          id={name}
          type={isShown ? "text" : input.type}
          aria-invalid={Boolean(error)}
          aria-describedby={note ? `${name}-note` : undefined}
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => watch(isShown)}
          onBlur={() => react("idle")}
          className="px-3.5 text-text-primary"
        />
        {isSecret && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-sm"
              aria-label={isShown ? "Hide password" : "Show password"}
              // Keeps the cursor in the field.
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => {
                setIsShown(!isShown);
                watch(!isShown);
              }}
            >
              {isShown ? <EyeOffIcon /> : <EyeIcon />}
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>
      {error ? (
        <FieldError id={`${name}-note`}>{error}</FieldError>
      ) : (
        hint && <FieldDescription id={`${name}-note`}>{hint}</FieldDescription>
      )}
    </Field>
  );
}
