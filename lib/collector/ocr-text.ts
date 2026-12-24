/** One recognized line, with its box in pixels of the image that was read. */
export type OcrLine = {
  text: string;
  confidence: number;
  bbox: { x0: number; y0: number; x1: number; y1: number };
};

export type OcrPick = {
  text: string;
  /** Average confidence of the lines used, 0–100. */
  confidence: number;
  /** "subtitle": lines at the bottom of a frame; "card": text spread over the image. */
  layout: "subtitle" | "card";
  lines: number;
};

const MIN_LINE_CONFIDENCE = 70;
const SUBTITLE_TOP = 0.55;

function letterCount(text: string): number {
  return (text.match(/\p{L}/gu) ?? []).length;
}

/** Cleans one subtitle line: OCR edge noise, dialogue dashes, sound cues, music notes. */
export function cleanOcrLine(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/^[\s|_~*•·=+\\/<>[\]{}]+|[\s|_~*•·=+\\/<>[\]{}]+$/g, "")
    .replace(/^[-–—]\s*/, "")
    .replace(/[♪♫#]+/g, " ")
    .replace(/\[[^\]]*\]|\([A-Z\s]+\)/g, " ")
    .replace(/(^|\s)\|(?=\s|$)/g, "$1I")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Turns the lines found in one screenshot into a single quote candidate, or null.
 * Subtitles sit in the lower part of the frame, so those lines win when present;
 * otherwise the screenshot is treated as a text card and read top to bottom.
 */
export function pickQuoteText(lines: readonly OcrLine[], imageHeight: number): OcrPick | null {
  const good = lines
    .map((line) => ({ ...line, text: cleanOcrLine(line.text) }))
    .filter((line) => line.confidence >= MIN_LINE_CONFIDENCE && letterCount(line.text) >= 2);
  if (good.length === 0 || imageHeight <= 0) return null;

  const centre = (line: OcrLine) => (line.bbox.y0 + line.bbox.y1) / 2 / imageHeight;
  const bottom = good.filter((line) => centre(line) >= SUBTITLE_TOP);
  const layout = bottom.length > 0 ? "subtitle" : "card";
  const chosen = (layout === "subtitle" ? bottom : good).sort((a, b) => a.bbox.y0 - b.bbox.y0 || a.bbox.x0 - b.bbox.x0);

  const text = chosen
    .map((line) => line.text)
    .join(" ")
    .replace(/\s+([,.!?;:])/g, "$1")
    .replace(/\s+/g, " ")
    .replace(/^["']+|["']+$/g, "")
    .trim();

  const words = text.split(" ").filter((word) => letterCount(word) > 0);
  if (words.length < 2 || letterCount(text) < 8) return null;

  const confidence = Math.round(chosen.reduce((sum, line) => sum + line.confidence, 0) / chosen.length);
  return { text, confidence, layout, lines: chosen.length };
}

/** "Before_Sunrise (12).png", "(3)The.Big.Door.Prize.png", "Kino_s Journey (1).png" → readable titles. */
export function titleFromScreenshotName(name: string): string {
  return name
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/\(\d+\)/g, " ")
    .replace(/\((?:s|season\s*)\d+\)/gi, " ")
    .replace(/_s\b/g, "'s")
    .replace(/[._]+/g, " ")
    .replace(/(\p{L})-(\p{L})/gu, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();
}
