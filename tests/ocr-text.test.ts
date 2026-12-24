import { describe, expect, it } from "vitest";
import { cleanOcrLine, pickQuoteText, titleFromScreenshotName, type OcrLine } from "@/lib/collector/ocr-text";

// Made-up OCR output for a 1000-pixel-tall frame. None of this is a real quote.
const line = (text: string, y: number, confidence = 92): OcrLine => ({
  text,
  confidence,
  bbox: { x0: 100, y0: y, x1: 900, y1: y + 40 },
});

describe("picking the quote from OCR lines", () => {
  it("joins the subtitle lines at the bottom and ignores text higher up", () => {
    const pick = pickQuoteText(
      [line("SIGN ON A WALL", 120), line("This is a made-up", 860), line("subtitle for a test.", 910)],
      1000,
    );
    expect(pick).toEqual({ text: "This is a made-up subtitle for a test.", confidence: 92, layout: "subtitle", lines: 2 });
  });

  it("reads a text card top to bottom when nothing sits at the bottom", () => {
    const pick = pickQuoteText([line("A made-up card", 300), line("with two lines.", 360)], 1000);
    expect(pick?.layout).toBe("card");
    expect(pick?.text).toBe("A made-up card with two lines.");
  });

  it("drops low-confidence lines and rejects results that are too short", () => {
    expect(pickQuoteText([line("garbled", 880, 40)], 1000)).toBeNull();
    expect(pickQuoteText([line("Okay.", 880)], 1000)).toBeNull();
  });

  it("cleans dialogue dashes, sound cues, music notes and edge noise", () => {
    expect(cleanOcrLine("| - [sighs] Made-up words here |")).toBe("Made-up words here");
    expect(cleanOcrLine("♪ Made-up song line ♪")).toBe("Made-up song line");
    expect(cleanOcrLine("| said | would come")).toBe("said I would come");
  });
});

describe("titles from screenshot file names", () => {
  it.each([
    ["Before_Sunrise (12).png", "Before Sunrise"],
    ["(3)The.Big.Door.Prize.png", "The Big Door Prize"],
    ["Kino_s Journey (1).png", "Kino's Journey"],
    ["you(s4) (6).png", "you"],
    ["Death-Parade (2).png", "Death Parade"],
    [" No Longer Human (1).png", "No Longer Human"],
  ])("%s → %s", (file, title) => {
    expect(titleFromScreenshotName(file)).toBe(title);
  });
});
