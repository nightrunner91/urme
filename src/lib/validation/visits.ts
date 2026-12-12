import { z } from "zod";

import { t } from "@/lib/i18n";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function todayInChisinau(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Chisinau",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) {
    return false;
  }

  const parsed = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
  );
}

export const visitedOnSchema = z
  .string()
  .trim()
  .refine(isValidIsoDate, t.visits.errors.date)
  .refine((value) => value >= "1900-01-01", t.visits.errors.date)
  .refine((value) => value <= todayInChisinau(), t.visits.errors.dateFuture);

export const visitNoteSchema = z
  .string()
  .trim()
  .max(2000, t.visits.errors.note)
  .optional()
  .transform((value) => (value ? value : null));

export const visitCreateSchema = z.object({
  placeId: z.string().uuid(),
  visitedOn: visitedOnSchema,
  note: visitNoteSchema,
});

export const visitUpdateSchema = z.object({
  visitId: z.string().uuid(),
  visitedOn: visitedOnSchema,
  note: visitNoteSchema,
});

export type VisitCreateInput = z.infer<typeof visitCreateSchema>;
export type VisitUpdateInput = z.infer<typeof visitUpdateSchema>;
