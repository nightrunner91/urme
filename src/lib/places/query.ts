import { z } from "zod";

import { PLACE_CATEGORIES } from "@/lib/places/categories";

const bboxSchema = z
  .string()
  .transform((value) => value.split(",").map((part) => Number(part.trim())))
  .refine(
    (parts) =>
      parts.length === 4 &&
      parts.every((part) => Number.isFinite(part)) &&
      parts[1] > -90 &&
      parts[1] < 90 &&
      parts[3] > -90 &&
      parts[3] < 90 &&
      parts[0] > -180 &&
      parts[0] < 180 &&
      parts[2] > -180 &&
      parts[2] < 180 &&
      parts[0] < parts[2] &&
      parts[1] < parts[3],
    { message: "bbox must be minLng,minLat,maxLng,maxLat" },
  )
  .transform(([minLng, minLat, maxLng, maxLat]) => ({
    minLng,
    minLat,
    maxLng,
    maxLat,
  }));

export const placesQuerySchema = z.object({
  bbox: bboxSchema.optional(),
  q: z.string().trim().max(120).optional(),
  category: z.enum(PLACE_CATEGORIES).optional(),
  status: z.enum(["visited", "want", "none"]).optional(),
});

export type PlacesQuery = z.infer<typeof placesQuerySchema>;
export type BoundingBox = z.infer<typeof bboxSchema>;

export function parsePlacesQuery(searchParams: URLSearchParams) {
  const raw = Object.fromEntries(searchParams.entries());

  // Empty strings come from cleared filters; treat them as absent.
  for (const key of Object.keys(raw)) {
    if (raw[key] === "") {
      delete raw[key];
    }
  }

  return placesQuerySchema.parse(raw);
}
