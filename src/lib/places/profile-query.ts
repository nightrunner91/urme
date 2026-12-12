import "server-only";

import { and, count, countDistinct, desc, eq, inArray, isNull, or } from "drizzle-orm";

import { db } from "@/db";
import { photos, places, user, visits, wants } from "@/db/schema";
import type { PlaceCategory } from "@/lib/places/categories";
import {
  canViewPublicProfile,
  normalizeProfileHandle,
  toPublicIdentity,
  type PublicIdentity,
} from "@/lib/places/privacy";
import { derivePlaceStatus } from "@/lib/places/status";
import type { PlaceSummary } from "@/lib/places/types";

export type ProfilePlace = PlaceSummary & {
  isOwn: boolean;
  visitCount: number;
  lastVisitedOn: string | null;
};

export type ProfileVisitPhoto = {
  id: string;
  storageKey: string;
  width: number;
  height: number;
};

export type ProfileVisit = {
  id: string;
  visitedOn: string;
  note: string | null;
  placeId: string;
  placeName: string;
  placeIsCatalog: boolean;
  category: PlaceCategory;
  photos: ProfileVisitPhoto[];
};

export type UserStats = {
  visits: number;
  placesVisited: number;
  wants: number;
  photos: number;
  ownPlaces: number;
};

export type PublicProfile = {
  identity: PublicIdentity;
  stats: UserStats;
  places: ProfilePlace[];
  wants: ProfilePlace[];
  ownPlaces: ProfilePlace[];
  visits: ProfileVisit[];
};

const STATUS_ORDER = { visited: 0, want: 1, none: 2 } as const;

function sortProfilePlaces(list: ProfilePlace[]): ProfilePlace[] {
  return list.sort((a, b) => {
    if (a.status !== b.status) {
      return STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
    }

    if (a.status === "visited" && b.status === "visited") {
      return (b.lastVisitedOn ?? "").localeCompare(a.lastVisitedOn ?? "");
    }

    return (a.nameRu ?? a.name).localeCompare(b.nameRu ?? b.name, "ru");
  });
}

/**
 * Catalog places the user marked plus every place the user added.
 * Unmarked catalog places stay out of the personal cabinet.
 */
export async function listProfilePlaces(userId: string): Promise<ProfilePlace[]> {
  const [placeRows, visitRows, wantRows, coverRows] = await Promise.all([
    db
      .select({
        id: places.id,
        slug: places.slug,
        name: places.name,
        nameRu: places.nameRu,
        category: places.category,
        lat: places.lat,
        lng: places.lng,
        address: places.address,
        ownerId: places.ownerId,
        coverPhotoId: places.coverPhotoId,
      })
      .from(places)
      .where(or(isNull(places.ownerId), eq(places.ownerId, userId)))
      .orderBy(places.name),
    db
      .select({ placeId: visits.placeId, visitedOn: visits.visitedOn })
      .from(visits)
      .where(eq(visits.userId, userId))
      .orderBy(desc(visits.visitedOn)),
    db
      .select({ placeId: wants.placeId })
      .from(wants)
      .where(eq(wants.userId, userId)),
    db
      .select({
        id: photos.id,
        placeId: photos.placeId,
        storageKey: photos.storageKey,
      })
      .from(photos)
      .innerJoin(places, eq(photos.placeId, places.id))
      .where(
        and(
          isNull(photos.userId),
          or(isNull(places.ownerId), eq(places.ownerId, userId)),
        ),
      ),
  ]);

  const covers = new Map<string, string>();
  const photosById = new Map(coverRows.map((photo) => [photo.id, photo]));

  for (const row of placeRows) {
    const cover =
      (row.coverPhotoId ? photosById.get(row.coverPhotoId) : undefined) ??
      coverRows.find((photo) => photo.placeId === row.id);

    if (cover) covers.set(row.id, cover.storageKey);
  }

  const visitCounts = new Map<string, number>();
  const lastVisited = new Map<string, string>();

  for (const row of visitRows) {
    visitCounts.set(row.placeId, (visitCounts.get(row.placeId) ?? 0) + 1);
    if (!lastVisited.has(row.placeId)) {
      lastVisited.set(row.placeId, row.visitedOn);
    }
  }

  const wanted = new Set(wantRows.map((row) => row.placeId));

  const list = placeRows
    .map(({ ownerId, ...place }): ProfilePlace => {
      const isOwn = ownerId !== null;

      return {
        ...place,
        isOwn,
        coverKey: covers.get(place.id) ?? null,
        status: derivePlaceStatus({
          hasVisits: visitCounts.has(place.id),
          hasWant: wanted.has(place.id),
        }),
        visitCount: visitCounts.get(place.id) ?? 0,
        lastVisitedOn: lastVisited.get(place.id) ?? null,
      };
    })
    .filter((place) => place.isOwn || place.status !== "none");

  return sortProfilePlaces(list);
}

export async function getUserStats(userId: string): Promise<UserStats> {
  const [visitCount, placesVisited, photoCount, ownPlaceCount, wantRows, visitedRows] =
    await Promise.all([
      db
        .select({ value: count() })
        .from(visits)
        .where(eq(visits.userId, userId)),
      db
        .select({ value: countDistinct(visits.placeId) })
        .from(visits)
        .where(eq(visits.userId, userId)),
      db
        .select({ value: count() })
        .from(photos)
        .where(eq(photos.userId, userId)),
      db
        .select({ value: count() })
        .from(places)
        .where(eq(places.ownerId, userId)),
      db
        .select({ placeId: wants.placeId })
        .from(wants)
        .where(eq(wants.userId, userId)),
      db
        .select({ placeId: visits.placeId })
        .from(visits)
        .where(eq(visits.userId, userId)),
    ]);

  const visitedPlaces = new Set(visitedRows.map((row) => row.placeId));
  const activeWants = wantRows.filter((row) => !visitedPlaces.has(row.placeId));

  return {
    visits: visitCount[0]?.value ?? 0,
    placesVisited: placesVisited[0]?.value ?? 0,
    wants: activeWants.length,
    photos: photoCount[0]?.value ?? 0,
    ownPlaces: ownPlaceCount[0]?.value ?? 0,
  };
}

async function listProfileVisits(userId: string): Promise<ProfileVisit[]> {
  const visitRows = await db
    .select({
      id: visits.id,
      visitedOn: visits.visitedOn,
      note: visits.note,
      placeId: visits.placeId,
      placeName: places.name,
      placeNameRu: places.nameRu,
      category: places.category,
      ownerId: places.ownerId,
    })
    .from(visits)
    .innerJoin(places, eq(visits.placeId, places.id))
    .where(eq(visits.userId, userId))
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
    );

  const photosByVisit = new Map<string, ProfileVisitPhoto[]>();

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
    id: visit.id,
    visitedOn: visit.visitedOn,
    note: visit.note,
    placeId: visit.placeId,
    placeName: visit.placeNameRu ?? visit.placeName,
    placeIsCatalog: visit.ownerId === null,
    category: visit.category,
    photos: photosByVisit.get(visit.id) ?? [],
  }));
}

/**
 * Returns null for a closed profile, a missing handle, or an unknown user.
 * The view is built from an explicit whitelist, so email and the privacy
 * switch never reach the page.
 */
export async function getPublicProfile(
  rawHandle: string,
): Promise<PublicProfile | null> {
  const handle = normalizeProfileHandle(rawHandle);

  if (!handle) {
    return null;
  }

  const [account] = await db
    .select({
      id: user.id,
      name: user.name,
      handle: user.handle,
      isPublic: user.isPublic,
      email: user.email,
    })
    .from(user)
    .where(and(eq(user.handle, handle), eq(user.isPublic, true)))
    .limit(1);

  if (!account || !canViewPublicProfile(account)) {
    return null;
  }

  const [stats, profilePlaces, profileVisits] = await Promise.all([
    getUserStats(account.id),
    listProfilePlaces(account.id),
    listProfileVisits(account.id),
  ]);

  const identity = toPublicIdentity(account);

  return {
    identity,
    stats,
    places: profilePlaces,
    wants: profilePlaces.filter((place) => place.status === "want"),
    ownPlaces: profilePlaces.filter((place) => place.isOwn),
    visits: profileVisits,
  };
}
