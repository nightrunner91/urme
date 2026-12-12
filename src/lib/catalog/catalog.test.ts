import { describe, expect, it } from "vitest";

import { loadCatalog } from "./load";
import { validateCatalogPlace } from "./schema";

const validPlace = {
  slug: "test-place",
  name: "Test Place",
  category: "museum" as const,
  lat: 47.02,
  lng: 28.83,
  description:
    "Короткое описание на русском языке, которого достаточно для проверки схемы каталога и его обязательных полей. Второе предложение добавляет длину.",
  source: "wikidata" as const,
  sourceUrl: "https://www.wikidata.org/wiki/Q1",
  license: "CC0",
  photo: {
    commonsFile: "File:Example.jpg",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Example.jpg",
    author: "Test Author",
    license: "CC BY-SA 4.0",
  },
};

describe("catalog schema", () => {
  it("accepts a complete catalog place", () => {
    expect(validateCatalogPlace(validPlace).slug).toBe("test-place");
  });

  it("rejects a photo without attribution", () => {
    expect(() =>
      validateCatalogPlace({
        ...validPlace,
        photo: { ...validPlace.photo, author: " " },
      }),
    ).toThrow();
  });

  it("rejects a photo licence outside the allowlist", () => {
    expect(() =>
      validateCatalogPlace({
        ...validPlace,
        photo: { ...validPlace.photo, license: "All rights reserved" },
      }),
    ).toThrow();
  });

  it("rejects a source from visit.chisinau.md", () => {
    expect(() =>
      validateCatalogPlace({
        ...validPlace,
        sourceUrl: "https://visit.chisinau.md/ro/object/test/",
      }),
    ).toThrow();
  });
});

describe("catalog content", () => {
  it("holds 25-30 curated places with complete attribution", async () => {
    const catalog = await loadCatalog();

    expect(catalog.length).toBeGreaterThanOrEqual(25);
    expect(catalog.length).toBeLessThanOrEqual(30);

    for (const place of catalog) {
      expect(place.source).toBeTruthy();
      expect(place.sourceUrl).toMatch(/^https:\/\//);

      if (place.photo) {
        expect(place.photo.author.length).toBeGreaterThan(0);
        expect(place.photo.license.length).toBeGreaterThan(0);
        expect(place.photo.sourceUrl).toContain("commons.wikimedia.org");
      }
    }
  });

  it("uses unique slugs and coordinates inside Chișinău", async () => {
    const catalog = await loadCatalog();
    const slugs = new Set(catalog.map((place) => place.slug));

    expect(slugs.size).toBe(catalog.length);

    for (const place of catalog) {
      expect(place.lat).toBeGreaterThan(46.9);
      expect(place.lat).toBeLessThan(47.1);
      expect(place.lng).toBeGreaterThan(28.7);
      expect(place.lng).toBeLessThan(28.95);
    }
  });
});
