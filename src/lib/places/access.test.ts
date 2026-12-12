import { describe, expect, it } from "vitest";

import { canViewPlace, ownsPlace, ownsVisit } from "./access";

describe("canViewPlace", () => {
  it("shows catalog places to guests and signed-in users", () => {
    expect(canViewPlace(null, { ownerId: null })).toBe(true);
    expect(canViewPlace("user-1", { ownerId: null })).toBe(true);
  });

  it("shows a personal place only to its owner", () => {
    expect(canViewPlace("user-1", { ownerId: "user-1" })).toBe(true);
    expect(canViewPlace("user-2", { ownerId: "user-1" })).toBe(false);
    expect(canViewPlace(null, { ownerId: "user-1" })).toBe(false);
  });
});

describe("ownsVisit", () => {
  it("accepts the author and rejects everyone else", () => {
    expect(ownsVisit("user-1", { userId: "user-1" })).toBe(true);
    expect(ownsVisit("user-2", { userId: "user-1" })).toBe(false);
  });
});

describe("ownsPlace", () => {
  it("accepts the author of a personal place", () => {
    expect(ownsPlace("user-1", { ownerId: "user-1" })).toBe(true);
  });

  it("rejects other users and the curated catalog", () => {
    expect(ownsPlace("user-2", { ownerId: "user-1" })).toBe(false);
    expect(ownsPlace("user-1", { ownerId: null })).toBe(false);
  });
});
