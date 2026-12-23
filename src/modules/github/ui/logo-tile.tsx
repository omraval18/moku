import { Art } from "@/shared/ui/art";

/** Brand logos keep their colours, so they get a white tile in both themes. */
export function LogoTile({ name }: { name: string }) {
  return (
    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-separator-border bg-text-white">
      <Art src={`/connectors/${name}.svg`} className="size-6 object-contain" />
    </span>
  );
}
