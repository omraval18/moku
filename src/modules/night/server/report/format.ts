import "server-only";

// The machine's time zone. Set `TZ` to change it.
const clock = new Intl.DateTimeFormat("en-GB", { timeStyle: "medium" });
const stamp = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZoneName: "short",
});
const number = new Intl.NumberFormat("en-US");

export const time = (iso: string) => clock.format(new Date(iso));
export const dateTime = (iso: string) => stamp.format(new Date(iso));
export const count = (value: number) => number.format(value);

export const plural = (value: number, word: string) =>
  `${count(value)} ${word}${value === 1 ? "" : "s"}`;

export function duration(from: string, to: string) {
  const minutes = Math.floor((Date.parse(to) - Date.parse(from)) / 60_000);
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}
