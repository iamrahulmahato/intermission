import { describe, expect, it } from "vitest";
import { darkWords, moodStrength, suggestMoods } from "@/lib/collector/suggest";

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

  it("rates one common word as a weak match and several as a clear one", () => {
    expect(moodStrength("A made-up line about the kettle and time")).toBe(1);
    expect(moodStrength("Made-up: you are not alone, your friends are together with you")).toBeGreaterThanOrEqual(2);
    expect(moodStrength("A made-up line about a kettle")).toBe(0);
  });

  it("returns at most two moods by default and nothing when no hint matches", () => {
    expect(suggestMoods("love friends future worry tired strong miss sad behind fail").length).toBeLessThanOrEqual(2);
    expect(suggestMoods("A made-up line about a kettle")).toEqual([]);
  });

  it("uses Need perspective only as a fallback, not for every line", () => {
    expect(suggestMoods("A made-up line about life, time and love")).toEqual(["heartbreak"]);
    expect(suggestMoods("A made-up line about life and the world")).toEqual(["perspective"]);
  });

  it("counts phrases more than single words and drops weak second moods", () => {
    expect(suggestMoods("Made-up: never give up on the road")[0]).toBe("burnt-out");
    expect(suggestMoods("Made-up: you are not alone, my friends are here, I remember")).toEqual(["lonely"]);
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
