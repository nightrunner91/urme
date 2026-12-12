import { describe, expect, it } from "vitest";

import { ownPlaceCreateSchema } from "./places";

const validPlace = {
  name: "Двор на Армянской",
  category: "other" as const,
  address: "",
  description: "",
  openingHours: "",
  website: "",
  lat: 47.0245,
  lng: 28.8372,
};

describe("ownPlaceCreateSchema", () => {
  it("accepts a place inside Chișinău and normalises empty fields", () => {
    const parsed = ownPlaceCreateSchema.parse(validPlace);

    expect(parsed.name).toBe("Двор на Армянской");
    expect(parsed.address).toBeNull();
    expect(parsed.website).toBeNull();
  });

  it("coerces coordinates submitted as strings", () => {
    const parsed = ownPlaceCreateSchema.parse({
      ...validPlace,
      lat: "47.01",
      lng: "28.85",
    });

    expect(parsed.lat).toBe(47.01);
    expect(parsed.lng).toBe(28.85);
  });

  it("rejects a point outside Chișinău", () => {
    expect(() =>
      ownPlaceCreateSchema.parse({ ...validPlace, lat: 55.75 }),
    ).toThrow();
    expect(() =>
      ownPlaceCreateSchema.parse({ ...validPlace, lng: 37.61 }),
    ).toThrow();
  });

  it("rejects a website that is not an http(s) URL", () => {
    expect(() =>
      ownPlaceCreateSchema.parse({ ...validPlace, website: "javascript:alert(1)" }),
    ).toThrow();
  });

  it("requires a name and a known category", () => {
    expect(() =>
      ownPlaceCreateSchema.parse({ ...validPlace, name: "A" }),
    ).toThrow();
    expect(() =>
      ownPlaceCreateSchema.parse({ ...validPlace, category: "zoo" }),
    ).toThrow();
  });
});
