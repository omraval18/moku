const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/** `gpt-6.1-sol` is "GPT-6.1 Sol", `claude-haiku-4-5-20251001` is "Haiku 4.5". */
export function modelName(id: string) {
  const [maker, ...rest] = id.replace(/-\d{8}$/, "").split("-");
  if (maker === "gpt") {
    const [version, ...words] = rest;
    return [`GPT-${version}`, ...words.map(capital)].join(" ");
  }
  if (maker === "claude") {
    const words = rest.filter((part) => !/^\d+$/.test(part)).map(capital);
    const version = rest.filter((part) => /^\d+$/.test(part)).join(".");
    return [...words, version].join(" ").trim();
  }
  if (rest.length) return [maker, ...rest].map(capital).join(" ");
  return id;
}
