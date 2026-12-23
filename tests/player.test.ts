import { describe, expect, it } from "vitest";
import {
  changeFilter,
  currentId,
  goNext,
  goPrevious,
  initialPlayerState,
  pickUnseen,
  remainingCount,
  restart,
} from "@/lib/select/player";
import { seededRandom } from "./helpers";

const pool = ["q1", "q2", "q3", "q4", "q5", "q6", "q7"];

describe("no-repeat shuffle", () => {
  it("shows every quote once before the end card", () => {
    for (let seed = 1; seed <= 25; seed++) {
      const random = seededRandom(seed);
      let state = initialPlayerState("q3");
      const shown = [currentId(state)];
      for (let i = 0; i < pool.length - 1; i++) {
        state = goNext(state, pool, random);
        shown.push(currentId(state));
      }
      expect(new Set(shown).size).toBe(pool.length);
      expect(remainingCount(state, pool)).toBe(0);

      state = goNext(state, pool, random);
      expect(state.ended).toBe(true);
      expect(currentId(state)).toBeNull();
    }
  });

  it("returns null from pickUnseen when everything was seen", () => {
    expect(pickUnseen(["a", "b"], new Set(["a", "b"]), Math.random)).toBeNull();
    expect(pickUnseen(["a", "b"], new Set(["a"]), () => 0.99)).toBe("b");
  });

  it("goes back through history and forward again without picking new quotes", () => {
    const random = seededRandom(7);
    let state = initialPlayerState("q1");
    state = goNext(state, pool, random);
    state = goNext(state, pool, random);
    const third = currentId(state);
    const seenBefore = state.seen.length;

    state = goPrevious(state, pool);
    state = goPrevious(state, pool);
    expect(currentId(state)).toBe("q1");

    state = goNext(state, pool, random);
    state = goNext(state, pool, random);
    expect(currentId(state)).toBe(third);
    expect(state.seen.length).toBe(seenBefore);
  });

  it("leaves the end card when going back", () => {
    const random = seededRandom(3);
    let state = initialPlayerState("q1");
    const small = ["q1", "q2"];
    state = goNext(state, small, random);
    const last = currentId(state);
    state = goNext(state, small, random);
    expect(state.ended).toBe(true);
    state = goPrevious(state, small);
    expect(state.ended).toBe(false);
    expect(currentId(state)).toBe(last);
  });

  it("keeps the current quote when it fits the new filter, otherwise moves on", () => {
    const random = seededRandom(11);
    const state = initialPlayerState("q1");
    expect(currentId(changeFilter(state, "anime", ["q1", "q2"], random))).toBe("q1");

    const moved = changeFilter(state, "anime", ["q5", "q6"], random);
    expect(["q5", "q6"]).toContain(currentId(moved));
    expect(moved.filter).toBe("anime");
  });

  it("shows the end card when a filter has nothing new left", () => {
    const random = seededRandom(5);
    let state = initialPlayerState("q1");
    state = goNext(state, ["q1", "q2"], random);
    const filtered = changeFilter(state, "series", ["q1"], random);
    expect(filtered.ended).toBe(true);
  });

  it("starts over with a fresh pool and avoids repeating the last quote", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const random = seededRandom(seed);
      let state = initialPlayerState("q1");
      while (!state.ended) state = goNext(state, pool, random);
      const last = state.history[state.history.length - 1];
      state = restart(state, pool, random);
      expect(state.ended).toBe(false);
      expect(currentId(state)).not.toBe(last);
      expect(state.seen).toHaveLength(1);
    }
  });

  it("handles an empty pool", () => {
    const state = initialPlayerState(null);
    expect(currentId(state)).toBeNull();
    expect(goNext(state, [], Math.random).ended).toBe(true);
  });
});
