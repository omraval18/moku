import { ChevronRightIcon, SearchIcon } from "lucide-react";
import { useEffect, useState } from "react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import { useLibrarySearch } from "../client/library";
import { libraryIdIn } from "../library";

const installs = new Intl.NumberFormat("en", { notation: "compact" });

type Props = {
  value: string;
  onChange: (value: string) => void;
  onPick: (id: string) => void;
};

export function LibrarySearchStep({ value, onChange, onPick }: Props) {
  const text = value.trim();
  const pasted = libraryIdIn(text);
  const [wanted, setWanted] = useState(pasted ? "" : text);
  const search = useLibrarySearch(wanted);
  const isWaiting = text.length >= 2 && !pasted && text !== wanted;

  useEffect(() => {
    const timer = setTimeout(() => setWanted(pasted ? "" : text), 250);
    return () => clearTimeout(timer);
  }, [text, pasted]);

  const results = pasted
    ? [{ id: pasted, name: pasted.split("/")[2], installs: null }]
    : text.length >= 2
      ? search.data
      : [];

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <InputGroup>
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput
          autoFocus
          aria-label="Search skills"
          placeholder="Search, or paste a skills.sh link"
          autoComplete="off"
          spellCheck={false}
          maxLength={300}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </InputGroup>
      <div className="h-80 min-h-0 overflow-y-auto [scrollbar-width:thin]">
        {search.error && !pasted ? (
          <p role="alert" className="p-2 text-body-regular text-text-secondary">
            {search.error.message}
          </p>
        ) : !results ? (
          <Skeleton className="h-40 rounded-2xl" />
        ) : (
          <ul className="flex flex-col" aria-busy={isWaiting}>
            {results.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onPick(item.id)}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-xl p-2 text-start outline-none transition-colors duration-150 hover:bg-background-tertiary-default/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body-medium">
                      {item.name}
                    </span>
                    <span className="block truncate text-body-2-regular text-text-secondary">
                      {item.id.split("/").slice(0, 2).join("/")}
                    </span>
                  </span>
                  {item.installs !== null && (
                    <span className="shrink-0 text-body-2-regular text-text-secondary tabular-nums">
                      {installs.format(item.installs)} installs
                    </span>
                  )}
                  <ChevronRightIcon
                    className="size-4 shrink-0 text-text-secondary"
                    aria-hidden
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
        {results?.length === 0 && !isWaiting && !search.error && (
          <p className="p-2 text-body-regular text-text-secondary">
            {text.length < 2
              ? "Try “security”, “testing” or the name of a framework."
              : `Nothing found for “${text}”.`}
          </p>
        )}
      </div>
    </div>
  );
}
