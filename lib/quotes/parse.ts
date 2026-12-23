import type { z } from "zod";
import { QuoteSchema, type Quote } from "./schema";

export type QuoteProblem = {
  /** 1-based position in the file, or 0 for problems with the whole file. */
  entry: number;
  id: string | null;
  path: string;
  message: string;
};

export class QuotesFileError extends Error {
  readonly problems: QuoteProblem[];

  constructor(problems: QuoteProblem[], fileLabel: string) {
    super(formatProblems(problems, fileLabel));
    this.name = "QuotesFileError";
    this.problems = problems;
  }
}

function readId(entry: unknown): string | null {
  if (entry && typeof entry === "object" && "id" in entry) {
    const id = (entry as { id: unknown }).id;
    if (typeof id === "string" && id.length > 0 && id.length <= 120) return id;
  }
  return null;
}

function formatPath(path: readonly PropertyKey[]): string {
  return path
    .map((part, i) =>
      typeof part === "number" ? `[${part}]` : `${i === 0 ? "" : "."}${String(part)}`,
    )
    .join("");
}

/** Zod's messages never include the input value, so quote text can't leak. */
function describeIssue(issue: z.core.$ZodIssue): string {
  if (issue.code === "invalid_type" && issue.message.endsWith("received undefined")) {
    return "is missing";
  }
  return issue.message;
}

export function findQuoteProblems(raw: unknown): {
  quotes: Quote[];
  problems: QuoteProblem[];
} {
  if (!Array.isArray(raw)) {
    return {
      quotes: [],
      problems: [
        { entry: 0, id: null, path: "", message: "must be a JSON array of quotes" },
      ],
    };
  }

  const quotes: Quote[] = [];
  const problems: QuoteProblem[] = [];
  const firstSeenAt = new Map<string, number>();

  raw.forEach((value: unknown, index) => {
    const entry = index + 1;
    const id = readId(value);
    const result = QuoteSchema.safeParse(value);

    if (result.success) {
      quotes.push(result.data);
    } else {
      for (const issue of result.error.issues) {
        problems.push({
          entry,
          id,
          path: formatPath(issue.path),
          message: describeIssue(issue),
        });
      }
    }

    if (id) {
      const earlier = firstSeenAt.get(id);
      if (earlier === undefined) {
        firstSeenAt.set(id, entry);
      } else {
        problems.push({
          entry,
          id,
          path: "id",
          message: `is already used by entry #${earlier}`,
        });
      }
    }
  });

  return { quotes, problems };
}

const MAX_LISTED = 30;

export function formatProblems(problems: QuoteProblem[], fileLabel: string): string {
  const lines = problems.slice(0, MAX_LISTED).map((p) => {
    const where =
      p.entry === 0
        ? "the file"
        : `entry #${p.entry}${p.id ? ` (id "${p.id}")` : ""}`;
    const field = p.path ? `${p.path} ` : "";
    return `  - ${where}: ${field}${p.message}`;
  });
  if (problems.length > MAX_LISTED) {
    lines.push(`  ...and ${problems.length - MAX_LISTED} more`);
  }
  const count = problems.length === 1 ? "1 problem" : `${problems.length} problems`;
  return `${fileLabel} has ${count}:\n${lines.join("\n")}`;
}

/** Parses the whole file or throws a QuotesFileError that lists every problem. */
export function parseQuotesFile(raw: unknown, fileLabel = "data/quotes.json"): Quote[] {
  const { quotes, problems } = findQuoteProblems(raw);
  if (problems.length > 0) throw new QuotesFileError(problems, fileLabel);
  return quotes;
}
