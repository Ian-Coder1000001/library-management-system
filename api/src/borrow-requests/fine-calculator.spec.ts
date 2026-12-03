import { describe, it, expect } from "vitest";
import { calculateFine } from "./fine-calculator.js";

describe("calculateFine", () => {
  it("returns 0 when returned on time", () => {
    const due = new Date("2026-01-10");
    const returned = new Date("2026-01-10");
    expect(calculateFine(due, returned)).toBe(0);
  });

  it("charges for each day late", () => {
    const due = new Date("2026-01-10");
    const returned = new Date("2026-01-13");
    expect(calculateFine(due, returned)).toBe(30);
  });

  it("returns 0 when returned early", () => {
    const due = new Date("2026-01-10");
    const returned = new Date("2026-01-05");
    expect(calculateFine(due, returned)).toBe(0);
  });

  it("counts a part of a day as a full day", () => {
    const due = new Date("2026-01-10T00:00:00Z");
    const returned = new Date("2026-01-10T06:00:00Z");
    expect(calculateFine(due, returned)).toBe(10);
  });

  it("uses a custom rate per day", () => {
    const due = new Date("2026-01-10");
    const returned = new Date("2026-01-13");
    expect(calculateFine(due, returned, 25)).toBe(75);
  });
});
