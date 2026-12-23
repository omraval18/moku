"use client";

import { LockIcon } from "lucide-react";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useRepos } from "../client";

const maxShown = 30;

/** Type `owner/name`, or pick a repo once GitHub is connected. */
export function RepoField({
  value,
  error,
  onChange,
}: {
  value: string;
  error?: string;
  onChange: (repo: string) => void;
}) {
  const repos = useRepos();
  const search = value.trim().toLowerCase();
  const isPicked = repos.data?.some(({ name }) => name === value);
  const matches = (repos.data ?? []).filter(({ name }) =>
    name.toLowerCase().includes(search),
  );

  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor="project-repo">GitHub repo</FieldLabel>
      <Input
        id="project-repo"
        placeholder={repos.data ? "Search your repos" : "owner/name"}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        aria-invalid={Boolean(error)}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && <FieldError>{error}</FieldError>}
      {repos.error && <FieldError>{repos.error.message}</FieldError>}
      {!isPicked && matches.length > 0 && (
        <ul
          aria-label="Your repos"
          className="max-h-44 overflow-y-auto rounded-xl border border-border-button-default p-1 [scrollbar-width:thin]"
        >
          {matches.slice(0, maxShown).map(({ name, isPrivate }) => (
            <li key={name}>
              <button
                type="button"
                onClick={() => onChange(name)}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-start text-body-regular text-text-primary outline-none hover:bg-background-tertiary-default focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="min-w-0 flex-1 truncate">{name}</span>
                {isPrivate && (
                  <LockIcon
                    className="size-3.5 shrink-0 text-text-secondary"
                    aria-label="Private"
                  />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Field>
  );
}
