import { describe, expect, it } from "vitest";

import { emailSchema, handleSchema, passwordSchema } from "./auth";

describe("handleSchema", () => {
  it.each(["nick", "nick-2", "a-b-c", "user123"])("accepts %s", (handle) => {
    expect(handleSchema.safeParse(handle).success).toBe(true);
  });

  it.each(["", "ab", "nick_1", "-nick", "nick-", "a".repeat(25)])(
    "rejects %s",
    (handle) => {
      expect(handleSchema.safeParse(handle).success).toBe(false);
    },
  );

  it("normalizes case", () => {
    expect(handleSchema.parse(" Nick ")).toBe("nick");
  });
});

describe("emailSchema", () => {
  it("normalizes case and spaces", () => {
    expect(emailSchema.parse("  Nick@Example.COM ")).toBe("nick@example.com");
  });

  it("rejects malformed addresses", () => {
    expect(emailSchema.safeParse("not-an-email").success).toBe(false);
  });
});

describe("passwordSchema", () => {
  it("requires at least 8 characters", () => {
    expect(passwordSchema.safeParse("short").success).toBe(false);
    expect(passwordSchema.safeParse("long-enough").success).toBe(true);
  });
});
