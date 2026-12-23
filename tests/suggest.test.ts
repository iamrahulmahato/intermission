import { describe, expect, it } from "vitest";
import { darkWords, suggestMoods } from "@/lib/collector/suggest";

// Made-up sentences only.
describe("mood suggestions", () => {
  it("finds the strongest moods first", () => {
    expect(suggestMoods("I keep thinking and I worry my mind will never rest")[0]).toBe("overthinking");
    expect(suggestMoods("You are not alone. Your friends are right here, together.")[0]).toBe("lonely");
  });

  it("matches whole words and phrases, not parts of words", () => {
    expect(suggestMoods("Please don't give up yet")).toContain("burnt-out");
    expect(suggestMoods("A gloveless hand")).not.toContain("heartbreak");
  });

  it("returns at most three moods and nothing when no hint matches", () => {
    expect(suggestMoods("love friends future worry tired strong miss sad behind fail").length).toBeLessThanOrEqual(3);
    expect(suggestMoods("A made-up line about a kettle")).toEqual([]);
  });
});

describe("dark-word flags", () => {
  it("lists the words that triggered the flag", () => {
    expect(darkWords("A made-up line about revenge and hatred")).toEqual(["revenge", "hatred"]);
  });

  it("stays quiet for gentle lines and partial words", () => {
    expect(darkWords("Made-up words: diet, warm, skills")).toEqual([]);
  });
});
