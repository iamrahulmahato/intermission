import { describe, expect, it } from "vitest";
import { pickForDay, utcDayKey } from "@/lib/select/daily";

const items = Array.from({ length: 9 }, (_, i) => ({ id: `quote-${i}` }));

describe("quote of the day", () => {
  it("is the same all day long in UTC, wherever the server runs", () => {
    const morning = new Date("2026-03-10T00:00:01Z");
    const night = new Date("2026-03-10T23:59:59Z");
    expect(pickForDay(items, morning)).toEqual(pickForDay(items, night));
    expect(utcDayKey(new Date("2026-03-10T23:59:59-05:00"))).toBe("2026-03-11");
  });

  it("does not depend on the order of the file", () => {
    const date = new Date("2026-08-01T12:00:00Z");
    expect(pickForDay([...items].reverse(), date)).toEqual(pickForDay(items, date));
  });

  it("shows every quote once over n consecutive days", () => {
    const start = Date.UTC(2026, 0, 1);
    const picks = Array.from({ length: items.length }, (_, day) =>
      pickForDay(items, new Date(start + day * 86_400_000))?.id,
    );
    expect(new Set(picks).size).toBe(items.length);
  });

  it("never repeats on back-to-back days when there is a choice", () => {
    const start = Date.UTC(2026, 0, 1);
    for (let n = 2; n <= 12; n++) {
      const pool = items.slice(0, n);
      for (let day = 0; day < 40; day++) {
        const today = pickForDay(pool, new Date(start + day * 86_400_000));
        const tomorrow = pickForDay(pool, new Date(start + (day + 1) * 86_400_000));
        expect(today?.id).not.toBe(tomorrow?.id);
      }
    }
  });

  it("gives each mood its own rotation", () => {
    const date = new Date("2026-05-05T10:00:00Z");
    const picks = new Set(
      ["heartbreak", "lonely", "lost", "failed"].map((salt) => pickForDay(items, date, salt)?.id),
    );
    expect(picks.size).toBeGreaterThan(1);
  });

  it("returns null when there are no quotes", () => {
    expect(pickForDay([], new Date())).toBeNull();
  });
});
