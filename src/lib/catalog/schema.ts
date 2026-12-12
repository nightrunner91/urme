import { z } from "zod";

import { PLACE_CATEGORIES } from "@/lib/places/categories";

const allowedPhotoLicense =
  /^(CC0|Public domain|CC BY(-SA)? (2\.0|2\.5|3\.0|4\.0)( [A-Za-z-]+)?)$/;

const forbiddenHosts = [
  "visit.chisinau.md",
  "fbcdn.net",
  "facebook.com",
  "instagram.com",
  "tripadvisor.",
];

export const catalogPhotoSchema = z.object({
  commonsFile: z.string().startsWith("File:"),
  sourceUrl: z.string().url(),
  author: z.string().trim().min(1),
  license: z.string().trim().min(1),
  licenseUrl: z.string().url().optional(),
});

export const catalogPlaceSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().trim().min(1),
  nameRu: z.string().trim().min(1).optional(),
  category: z.enum(PLACE_CATEGORIES),
  lat: z.number().gte(45.0).lte(49.0),
  lng: z.number().gte(26.0).lte(31.0),
  address: z.string().trim().min(1).optional(),
  openingHours: z.string().trim().min(1).optional(),
  website: z.string().url().optional(),
  description: z.string().trim().min(120).max(900),
  source: z.enum(["wikidata", "osm", "wikipedia", "commons", "own"]),
  sourceUrl: z.string().url(),
  license: z.string().trim().min(1),
  photo: catalogPhotoSchema.optional(),
});

export type CatalogPlace = z.infer<typeof catalogPlaceSchema>;
export type CatalogPhoto = z.infer<typeof catalogPhotoSchema>;

export function validateCatalogPlace(value: unknown): CatalogPlace {
  const place = catalogPlaceSchema.parse(value);

  if (!allowedPhotoLicense.test(place.photo?.license ?? "CC0")) {
    throw new Error(
      `${place.slug}: photo licence "${place.photo?.license}" is not allowed`,
    );
  }

  const urls = [place.sourceUrl, place.website, place.photo?.sourceUrl].filter(
    (url): url is string => Boolean(url),
  );

  for (const url of urls) {
    const host = new URL(url).hostname;

    if (forbiddenHosts.some((forbidden) => host.includes(forbidden))) {
      throw new Error(`${place.slug}: forbidden source host ${host}`);
    }
  }

  return place;
}

/** Estimated reading-friendly label used on the attribution page. */
export function photoCredit(photo: CatalogPhoto): string {
  return `${photo.author} · ${photo.license} · Wikimedia Commons`;
}
