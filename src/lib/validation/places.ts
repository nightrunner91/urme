import { z } from "zod";

import { t } from "@/lib/i18n";
import { PLACE_CATEGORIES } from "@/lib/places/categories";

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .optional()
    .transform((value) => (value ? value : null));

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const websiteSchema = z
  .string()
  .trim()
  .max(300, t.ownPlace.errors.website)
  .optional()
  .transform((value) => (value ? value : null))
  .refine(
    (value) => value === null || isHttpUrl(value),
    t.ownPlace.errors.website,
  );

const latSchema = z.coerce
  .number()
  .finite(t.ownPlace.errors.coordinates)
  .min(45, t.ownPlace.errors.coordinates)
  .max(49, t.ownPlace.errors.coordinates);

const lngSchema = z.coerce
  .number()
  .finite(t.ownPlace.errors.coordinates)
  .min(26, t.ownPlace.errors.coordinates)
  .max(31, t.ownPlace.errors.coordinates);

const ownPlaceFields = {
  name: z
    .string()
    .trim()
    .min(2, t.ownPlace.errors.name)
    .max(120, t.ownPlace.errors.name),
  category: z.enum(PLACE_CATEGORIES, t.ownPlace.errors.category),
  address: optionalText(200, t.ownPlace.errors.address),
  description: optionalText(900, t.ownPlace.errors.description),
  openingHours: optionalText(200, t.ownPlace.errors.openingHours),
  website: websiteSchema,
  lat: latSchema,
  lng: lngSchema,
};

export const ownPlaceCreateSchema = z.object(ownPlaceFields);

export const ownPlaceUpdateSchema = z.object({
  placeId: z.string().uuid(),
  ...ownPlaceFields,
});

export type OwnPlaceCreateInput = z.input<typeof ownPlaceCreateSchema>;
export type OwnPlaceUpdateInput = z.input<typeof ownPlaceUpdateSchema>;
