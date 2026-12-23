/**
 * JSON.parse error messages can include a snippet of the file. For the quote
 * files that snippet could be quote text, so we only report line and column.
 */
export class JsonSyntaxError extends Error {
  constructor(fileLabel: string, line: number | null, column: number | null) {
    const where = line ? ` at line ${line}, column ${column ?? 1}` : "";
    super(`${fileLabel} is not valid JSON${where}. Check for a missing comma or quote mark.`);
    this.name = "JsonSyntaxError";
  }
}

function lineAndColumn(source: string, position: number): { line: number; column: number } {
  const before = source.slice(0, position);
  const line = before.split("\n").length;
  const column = position - before.lastIndexOf("\n");
  return { line, column };
}

export function parseJsonSafely(source: string, fileLabel: string): unknown {
  try {
    return JSON.parse(source);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const lineMatch = /line (\d+) column (\d+)/.exec(message);
    if (lineMatch) {
      throw new JsonSyntaxError(fileLabel, Number(lineMatch[1]), Number(lineMatch[2]));
    }
    const positionMatch = /position (\d+)/.exec(message);
    if (positionMatch) {
      const { line, column } = lineAndColumn(source, Number(positionMatch[1]));
      throw new JsonSyntaxError(fileLabel, line, column);
    }
    throw new JsonSyntaxError(fileLabel, null, null);
  }
}
