import "server-only";

/** Markup that is already safe. Everything else that goes into `html` is escaped. */
export class Html {
  constructor(readonly text: string) {}
}

const entities: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function render(value: unknown): string {
  if (value instanceof Html) return value.text;
  if (Array.isArray(value)) return value.map(render).join("");
  if (value === null || value === undefined || value === false) return "";
  return String(value).replace(/[&<>"']/g, (sign) => entities[sign]);
}

/** File names, errors and model text are data, so they never become markup. */
export function html(parts: TemplateStringsArray, ...values: unknown[]) {
  return new Html(
    parts.reduce(
      (page, part, index) => page + render(values[index - 1]) + part,
    ),
  );
}
