import { describe, expect, it } from "vitest";

import {
  canViewPublicProfile,
  normalizeProfileHandle,
  toPublicIdentity,
} from "./privacy";

describe("normalizeProfileHandle", () => {
  it("lowercases and trims a valid handle", () => {
    expect(normalizeProfileHandle("  Nikita-S ")).toBe("nikita-s");
  });

  it("rejects handles with forbidden characters", () => {
    expect(normalizeProfileHandle("nikita_s")).toBeNull();
    expect(normalizeProfileHandle("../admin")).toBeNull();
    expect(normalizeProfileHandle("")).toBeNull();
  });
});

describe("canViewPublicProfile", () => {
  it("allows an open profile with a handle", () => {
    expect(canViewPublicProfile({ isPublic: true, handle: "nikita" })).toBe(
      true,
    );
  });

  it("hides closed profiles", () => {
    expect(canViewPublicProfile({ isPublic: false, handle: "nikita" })).toBe(
      false,
    );
  });

  it("hides profiles without an address", () => {
    expect(canViewPublicProfile({ isPublic: true, handle: null })).toBe(false);
  });
});

describe("toPublicIdentity", () => {
  it("keeps only the name and handle", () => {
    const identity = toPublicIdentity({
      name: "Никита",
      handle: "nikita",
      email: "nikita@example.com",
      isPublic: true,
    });

    expect(identity).toEqual({ name: "Никита", handle: "nikita" });
    expect(Object.keys(identity)).not.toContain("email");
    expect(Object.keys(identity)).not.toContain("isPublic");
  });

  it("refuses a profile without a handle", () => {
    expect(() => toPublicIdentity({ name: "Никита", handle: null })).toThrow();
  });
});
