/** Such as "1h 4m" or "2m 9s". */
export function durationOf(from: string, to: string | number) {
  const end = typeof to === "number" ? to : Date.parse(to);
  const seconds = Math.max(0, Math.round((end - Date.parse(from)) / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const words = [
    hours && `${hours}h`,
    minutes && `${minutes}m`,
    !hours && `${seconds % 60}s`,
  ];
  return words.filter(Boolean).join(" ");
}
