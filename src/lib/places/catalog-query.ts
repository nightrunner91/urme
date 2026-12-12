import "server-only";

import { and, eq, ilike, isNull, or } from "drizzle-orm";

import { db } from "@/db";
import { places, visits, wants } from "@/db/schema";
import { derivePlaceStatus } from "@/lib/places/status";
import type { PlacesQuery } from "@/lib/places/query";
import type { PlaceSummary } from "@/lib/places/types";

export type { PlaceSummary };

export async function listCatalogPlaces(
  query: PlacesQuery,
  userId: string | null,
): Promise<PlaceSummary[]> {
  const conditions = [isNull(places.ownerId)];

  if (query.category) {
    conditions.push(eq(places.category, query.category));
  }

  if (query.q) {
    const pattern = `%${query.q}%`;
    const search = or(
      ilike(places.name, pattern),
      ilike(places.nameRu, pattern),
      ilike(places.address, pattern),
      ilike(places.description, pattern),
    );

    if (search) {
      conditions.push(search);
    }
  }

  const rows = await db
    .select({
      id: places.id,
      slug: places.slug,
      name: places.name,
      nameRu: places.nameRu,
      category: places.category,
      lat: places.lat,
      lng: places.lng,
      address: places.address,
    })
    .from(places)
    .where(and(...conditions))
    .orderBy(places.name);

  const visited = new Set<string>();
  const wanted = new Set<string>();

  if (userId) {
    const [visitRows, wantRows] = await Promise.all([
      db
        .selectDistinct({ placeId: visits.placeId })
        .from(visits)
        .where(eq(visits.userId, userId)),
      db
        .select({ placeId: wants.placeId })
        .from(wants)
        .where(eq(wants.userId, userId)),
    ]);

    for (const row of visitRows) visited.add(row.placeId);
    for (const row of wantRows) wanted.add(row.placeId);
  }

  return rows
    .map((row) => ({
      ...row,
      status: derivePlaceStatus({
        hasVisits: visited.has(row.id),
        hasWant: wanted.has(row.id),
      }),
    }))
    .filter((row) => !query.status || row.status === query.status)
    .filter((row) => {
      if (!query.bbox) return true;

      return (
        row.lng >= query.bbox.minLng &&
        row.lng <= query.bbox.maxLng &&
        row.lat >= query.bbox.minLat &&
        row.lat <= query.bbox.maxLat
      );
    });
}
