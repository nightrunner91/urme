import { describe, expect, it } from "vitest";

import {
  buildUploadKey,
  contentTypeForKey,
  fitDimensions,
  isOwnedUploadKey,
} from "./rules";

describe("buildUploadKey", () => {
  it("puts the file under the owner prefix and keeps the extension", () => {
    expect(buildUploadKey("user-1", "image/jpeg", "abc")).toBe(
      "uploads/user-1/abc.jpg",
    );
    expect(buildUploadKey("user-1", "image/webp", "abc")).toBe(
      "uploads/user-1/abc.webp",
    );
  });
});

describe("isOwnedUploadKey", () => {
  it("accepts keys generated for the same user", () => {
    expect(
      isOwnedUploadKey("user-1", "uploads/user-1/8f14e45f.jpg"),
    ).toBe(true);
  });

  it("rejects keys of another user", () => {
    expect(
      isOwnedUploadKey("user-2", "uploads/user-1/8f14e45f.jpg"),
    ).toBe(false);
  });

  it("rejects catalog keys and traversal", () => {
    expect(isOwnedUploadKey("user-1", "catalog/place.jpg")).toBe(false);
    expect(
      isOwnedUploadKey("user-1", "uploads/user-1/../user-2/photo.jpg"),
    ).toBe(false);
    expect(isOwnedUploadKey("user-1", "/uploads/user-1/photo.jpg")).toBe(false);
  });

  it("rejects unsupported extensions", () => {
    expect(isOwnedUploadKey("user-1", "uploads/user-1/photo.svg")).toBe(false);
  });
});

describe("contentTypeForKey", () => {
  it("maps stored extensions back to image types", () => {
    expect(contentTypeForKey("uploads/u/a.jpg")).toBe("image/jpeg");
    expect(contentTypeForKey("uploads/u/a.webp")).toBe("image/webp");
    expect(contentTypeForKey("uploads/u/a.svg")).toBeNull();
  });
});

describe("fitDimensions", () => {
  it("keeps small images unchanged", () => {
    expect(fitDimensions(800, 600)).toEqual({ width: 800, height: 600 });
  });

  it("scales the longest side to the limit", () => {
    expect(fitDimensions(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(fitDimensions(3000, 4000)).toEqual({ width: 1200, height: 1600 });
  });

  it("rounds to whole pixels and never returns zero", () => {
    expect(fitDimensions(1601, 1)).toEqual({ width: 1600, height: 1 });
    expect(fitDimensions(0, 100)).toEqual({ width: 0, height: 0 });
  });
});
