import "server-only";

import { and, asc, desc, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import { photos, visits, wants } from "@/db/schema";
import type { PlaceMarks } from "@/lib/places/status";

export type VisitPhoto = {
  id: string;
  storageKey: string;
  width: number;
  height: number;
};

export type VisitWithPhotos = {
  id: string;
  visitedOn: string;
  note: string | null;
  photos: VisitPhoto[];
};

export async function getPlaceMarks(
  userId: string,
  placeId: string,
): Promise<PlaceMarks> {
  const [visit, want] = await Promise.all([
    db
      .select({ id: visits.id })
      .from(visits)
      .where(and(eq(visits.userId, userId), eq(visits.placeId, placeId)))
      .limit(1),
    db
      .select({ placeId: wants.placeId })
      .from(wants)
      .where(and(eq(wants.userId, userId), eq(wants.placeId, placeId)))
      .limit(1),
  ]);

  return {
    hasVisits: visit.length > 0,
    hasWant: want.length > 0,
  };
}

export async function listPlaceVisits(
  userId: string,
  placeId: string,
): Promise<VisitWithPhotos[]> {
  const visitRows = await db
    .select({
      id: visits.id,
      visitedOn: visits.visitedOn,
      note: visits.note,
    })
    .from(visits)
    .where(and(eq(visits.userId, userId), eq(visits.placeId, placeId)))
    .orderBy(desc(visits.visitedOn), desc(visits.createdAt));

  if (visitRows.length === 0) {
    return [];
  }

  const photoRows = await db
    .select({
      id: photos.id,
      visitId: photos.visitId,
      storageKey: photos.storageKey,
      width: photos.width,
      height: photos.height,
    })
    .from(photos)
    .where(
      and(
        eq(photos.userId, userId),
        inArray(
          photos.visitId,
          visitRows.map((visit) => visit.id),
        ),
      ),
    )
    .orderBy(asc(photos.createdAt));

  const photosByVisit = new Map<string, VisitPhoto[]>();

  for (const photo of photoRows) {
    if (!photo.visitId) continue;

    const list = photosByVisit.get(photo.visitId) ?? [];
    list.push({
      id: photo.id,
      storageKey: photo.storageKey,
      width: photo.width,
      height: photo.height,
    });
    photosByVisit.set(photo.visitId, list);
  }

  return visitRows.map((visit) => ({
    ...visit,
    photos: photosByVisit.get(visit.id) ?? [],
  }));
}
