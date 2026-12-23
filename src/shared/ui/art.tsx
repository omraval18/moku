import { cx } from "@/utils/cx";

/** A decorative SVG from `public/`. Put the name of what it shows next to it. */
export function Art({ src, className }: { src: string; className: string }) {
  return (
    // biome-ignore lint/performance/noImgElement: a local SVG has nothing to optimise
    <img
      src={src}
      alt=""
      draggable={false}
      className={cx("shrink-0 select-none", className)}
    />
  );
}
