import { describe, expect, it } from "vitest";
import { generateKeyBetween, generateNKeysBetween } from "./fractional-index";
import { comparePositions } from "./position";

describe("fractional-index", () => {
  it("generates initial key when both bounds are null", () => {
    expect(generateKeyBetween(null, null)).toBe("a0");
  });

  it("appends and prepends keys in strict ASCII order", () => {
    const first = generateKeyBetween(null, null);
    const second = generateKeyBetween(first, null);
    const beforeFirst = generateKeyBetween(null, first);

    expect(comparePositions(beforeFirst, first)).toBeLessThan(0);
    expect(comparePositions(first, second)).toBeLessThan(0);
  });

  it("inserts between adjacent keys repeatedly without collisions", () => {
    let left = "a0";
    const right = "a1";

    for (let i = 0; i < 100; i += 1) {
      const mid = generateKeyBetween(left, right);
      expect(comparePositions(left, mid)).toBeLessThan(0);
      expect(comparePositions(mid, right)).toBeLessThan(0);
      left = mid;
    }
  });

  it("generates N strictly increasing keys between bounds", () => {
    const keys = generateNKeysBetween("a0", "a1", 10);
    expect(keys).toHaveLength(10);

    let prev = "a0";
    for (const key of keys) {
      expect(comparePositions(prev, key)).toBeLessThan(0);
      prev = key;
    }
    expect(comparePositions(prev, "a1")).toBeLessThan(0);
  });

  it("throws when lower bound is greater than or equal to upper bound", () => {
    expect(() => generateKeyBetween("a1", "a0")).toThrow();
    expect(() => generateKeyBetween("a0", "a0")).toThrow();
  });
});
