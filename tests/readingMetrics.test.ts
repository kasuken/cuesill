import { describe, expect, it } from "vitest";
import {
  calculateEffectiveFontSize,
  calculateProgress,
  calculateRemainingSeconds,
  calculateScrollDelta,
  formatRemainingTime,
} from "../src/utils/readingMetrics";

describe("reading metrics", () => {
  it("calculates elapsed-time scrolling with a bounded frame delta", () => {
    expect(calculateScrollDelta(16, 1)).toBeCloseTo(0.56);
    expect(calculateScrollDelta(1000, 1)).toBeCloseTo(3.5);
    expect(calculateScrollDelta(-20, 1)).toBe(0);
    expect(calculateScrollDelta(100, 8)).toBeCloseTo(14);
  });

  it("calculates progress and remaining time from scroll distance", () => {
    expect(calculateProgress(120, 500, 100)).toBe(30);
    expect(calculateProgress(500, 500, 600)).toBe(100);
    expect(calculateRemainingSeconds(35, 435, 100, 1)).toBeCloseTo(300 / 35);
  });

  it("fits typography to the reading width and keeps fixed sizes unchanged", () => {
    expect(calculateEffectiveFontSize(300, 32, true)).toBe(16);
    expect(calculateEffectiveFontSize(600, 32, true)).toBe(32);
    expect(calculateEffectiveFontSize(2000, 32, true)).toBe(96);
    expect(calculateEffectiveFontSize(300, 48, false)).toBe(48);
  });

  it("formats the remaining time as whole minutes", () => {
    expect(formatRemainingTime(0)).toBe("0 min");
    expect(formatRemainingTime(61)).toBe("2 min");
  });
});
