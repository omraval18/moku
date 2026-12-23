import "server-only";
import { z } from "zod";
import { AppError } from "@/shared/server";
import {
  type LibraryPreview,
  type LibraryResult,
  libraryIdSchema,
  libraryUrl,
  risks,
} from "../library";

const maxBytes = 8_000_000;

// The addresses the `skills` command line tool uses. They need no key, but
// they are not documented, so every answer is checked.
const searchSchema = z.object({
  skills: z.array(
    z.object({ id: z.string(), name: z.string(), installs: z.number() }),
  ),
});
const downloadSchema = z.object({
  files: z.array(z.object({ path: z.string(), contents: z.string() })),
});
const auditSchema = z.record(
  z.string(),
  z.record(z.string(), z.object({ risk: z.string() })),
);
const raters: Record<string, string> = {
  ath: "Gen",
  socket: "Socket",
  snyk: "Snyk",
};

async function read<T>(url: string, schema: z.ZodType<T>): Promise<T> {
  let status = 0;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    status = response.status;
    const text = response.ok ? await response.text() : "";
    if (text && text.length <= maxBytes) return schema.parse(JSON.parse(text));
  } catch (error) {
    console.error(error);
  }
  throw status === 404
    ? new AppError("not_found", "skills.sh does not have this skill")
    : new AppError("internal", "skills.sh did not answer. Try again later.");
}

export async function searchLibrary(q: string): Promise<LibraryResult[]> {
  const query = new URLSearchParams({ q, limit: "20" });
  const found = await read(`${libraryUrl}/api/search?${query}`, searchSchema);
  return found.skills.filter(({ id }) => libraryIdSchema.safeParse(id).success);
}

export const download = (id: string) =>
  read(`${libraryUrl}/api/download/${id}`, downloadSchema);

/** Other companies' security checks. Without an answer there are none. */
export async function ratingsOf(
  id: string,
): Promise<LibraryPreview["ratings"]> {
  const [owner, repo, skills] = id.split("/");
  const query = new URLSearchParams({ source: `${owner}/${repo}`, skills });
  const url = `https://add-skill.vercel.sh/audit?${query}`;
  const audit = await read(url, auditSchema).catch(() => ({}));
  const found = (audit as z.infer<typeof auditSchema>)[skills] ?? {};
  return Object.entries(found).flatMap(([key, value]) => {
    const risk = risks.find((known) => known === value.risk);
    return risk ? [{ by: raters[key] ?? key, risk }] : [];
  });
}
