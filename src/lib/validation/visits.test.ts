import { describe, expect, it } from "vitest";

import {
  isValidIsoDate,
  todayInChisinau,
  visitCreateSchema,
  visitedOnSchema,
} from "./visits";

const PLACE_ID = "8f14e45f-ce73-4f5e-8a1f-2b3c4d5e6f70";

describe("isValidIsoDate", () => {
  it("accepts real calendar dates", () => {
    expect(isValidIsoDate("2026-12-12")).toBe(true);
    expect(isValidIsoDate("2024-02-29")).toBe(true);
  });

  it("rejects invalid and impossible dates", () => {
    expect(isValidIsoDate("2026-13-01")).toBe(false);
    expect(isValidIsoDate("2026-02-30")).toBe(false);
    expect(isValidIsoDate("12.12.2026")).toBe(false);
  });
});

describe("visitedOnSchema", () => {
  it("accepts today in Chișinău", () => {
    expect(visitedOnSchema.safeParse(todayInChisinau()).success).toBe(true);
  });

  it("rejects future dates", () => {
    expect(visitedOnSchema.safeParse("2999-01-01").success).toBe(false);
  });

  it("rejects dates before 1900", () => {
    expect(visitedOnSchema.safeParse("1899-12-31").success).toBe(false);
  });
});

describe("visitCreateSchema", () => {
  it("accepts a date with an empty note", () => {
    const parsed = visitCreateSchema.parse({
      placeId: PLACE_ID,
      visitedOn: "2026-06-01",
      note: "   ",
    });

    expect(parsed.note).toBeNull();
  });

  it("trims the note", () => {
    const parsed = visitCreateSchema.parse({
      placeId: PLACE_ID,
      visitedOn: "2026-06-01",
      note: "  Хорошо  ",
    });

    expect(parsed.note).toBe("Хорошо");
  });

  it("rejects a non-uuid place and an overlong note", () => {
    expect(
      visitCreateSchema.safeParse({
        placeId: "place-1",
        visitedOn: "2026-06-01",
      }).success,
    ).toBe(false);

    expect(
      visitCreateSchema.safeParse({
        placeId: PLACE_ID,
        visitedOn: "2026-06-01",
        note: "x".repeat(2001),
      }).success,
    ).toBe(false);
  });
});
