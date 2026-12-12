import { describe, expect, it } from "vitest";

import { parsePlacesQuery } from "./query";

describe("parsePlacesQuery", () => {
  it("accepts an empty query", () => {
    expect(parsePlacesQuery(new URLSearchParams())).toEqual({});
  });

  it("parses filters", () => {
    const query = parsePlacesQuery(
      new URLSearchParams({
        q: "  музей ",
        category: "museum",
        status: "want",
      }),
    );

    expect(query).toEqual({ q: "музей", category: "museum", status: "want" });
  });

  it("parses a bounding box", () => {
    const query = parsePlacesQuery(
      new URLSearchParams({ bbox: "28.7,47.0,28.9,47.1" }),
    );

    expect(query.bbox).toEqual({
      minLng: 28.7,
      minLat: 47.0,
      maxLng: 28.9,
      maxLat: 47.1,
    });
  });

  it("rejects an inverted or incomplete box", () => {
    expect(() =>
      parsePlacesQuery(new URLSearchParams({ bbox: "28.9,47.0,28.7,47.1" })),
    ).toThrow();
    expect(() =>
      parsePlacesQuery(new URLSearchParams({ bbox: "28.7,47.0" })),
    ).toThrow();
  });

  it("rejects an unknown category", () => {
    expect(() =>
      parsePlacesQuery(new URLSearchParams({ category: "zoo" })),
    ).toThrow();
  });

  it("ignores empty values from cleared filter controls", () => {
    expect(
      parsePlacesQuery(
        new URLSearchParams({ q: "", category: "", status: "", bbox: "" }),
      ),
    ).toEqual({});
  });
});
