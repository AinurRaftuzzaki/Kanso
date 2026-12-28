import { describe, expect, it } from "vitest";
import { comparePositions } from "./position";

describe("comparePositions", () => {
  it("sorts fractional index strings in deterministic ASCII order", () => {
    const unsorted = ["a2", "a0", "a10", "a1", "Z9"];
    const sorted = [...unsorted].sort(comparePositions);
    expect(sorted).toEqual(["Z9", "a0", "a1", "a10", "a2"]);
  });

  it("returns 0 for equal positions", () => {
    expect(comparePositions("a0", "a0")).toBe(0);
  });
});
