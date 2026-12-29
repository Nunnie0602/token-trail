import { describe, expect, it } from "vitest";
import { MAX_SPEED_LEVEL, nextSpeedLevel, wordPoints } from "../src/scoring.ts";

describe("wordPoints", () => {
  it("gives more points to less likely words", () => {
    expect(wordPoints(0.05)).toBeGreaterThan(wordPoints(0.2));
    expect(wordPoints(0.2)).toBeGreaterThan(wordPoints(0.78));
  });

  it("matches the figures in the design document", () => {
    expect(wordPoints(0.78)).toBe(14);
    expect(wordPoints(0.05)).toBe(53);
  });

  it("still gives points for a certain word", () => {
    expect(wordPoints(1)).toBe(10);
  });
});

describe("nextSpeedLevel", () => {
  it("speeds up below 15% and calms down from 50%", () => {
    expect(nextSpeedLevel(1, 0.14)).toBe(2);
    expect(nextSpeedLevel(1, 0.15)).toBe(1);
    expect(nextSpeedLevel(1, 0.49)).toBe(1);
    expect(nextSpeedLevel(1, 0.5)).toBe(0);
  });

  it("stays between the slowest and the fastest level", () => {
    expect(nextSpeedLevel(0, 0.9)).toBe(0);
    expect(nextSpeedLevel(MAX_SPEED_LEVEL, 0.01)).toBe(MAX_SPEED_LEVEL);
  });
});
