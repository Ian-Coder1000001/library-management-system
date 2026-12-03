import { describe, it, expect } from "vitest";
import { averageRating } from "./rating.js";

describe("averageRating", () => {
  it("returns 0 when there are no ratings", () => {
    expect(averageRating([])).toBe(0);
  });

  it("averages the ratings", () => {
    expect(averageRating([4, 5])).toBe(4.5);
  });

  it("rounds to one decimal place", () => {
    expect(averageRating([5, 4, 4])).toBe(4.3);
  });
});
