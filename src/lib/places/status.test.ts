import { describe, expect, it } from "vitest";

import { derivePlaceStatus } from "./status";

describe("derivePlaceStatus", () => {
  it("returns none without marks", () => {
    expect(derivePlaceStatus({ hasVisits: false, hasWant: false })).toBe("none");
  });

  it("returns want when only wanted", () => {
    expect(derivePlaceStatus({ hasVisits: false, hasWant: true })).toBe("want");
  });

  it("returns visited when only visited", () => {
    expect(derivePlaceStatus({ hasVisits: true, hasWant: false })).toBe(
      "visited",
    );
  });

  it("prefers visited over want", () => {
    expect(derivePlaceStatus({ hasVisits: true, hasWant: true })).toBe(
      "visited",
    );
  });
});
