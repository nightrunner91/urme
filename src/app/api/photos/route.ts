import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { photos, places, visits } from "@/db/schema";
import { canViewPlace } from "@/lib/places/access";
import { contentTypeForKey, isOwnedUploadKey } from "@/lib/photos/rules";
import { getSession } from "@/lib/session";
import { headObject } from "@/lib/storage";
import {
  photoConfirmSchema,
  uploadedObjectLimits,
} from "@/lib/validation/photos";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getSession();

  if (!session?.user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = photoConfirmSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const { key, placeId, visitId, width, height } = parsed.data;
  const userId = session.user.id;

  if (!isOwnedUploadKey(userId, key)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const [place] = await db
    .select({ id: places.id, ownerId: places.ownerId })
    .from(places)
    .where(eq(places.id, placeId))
    .limit(1);

  if (!place || !canViewPlace(userId, place)) {
    return Response.json({ error: "Place not found" }, { status: 404 });
  }

  if (visitId) {
    const [visit] = await db
      .select({ id: visits.id, placeId: visits.placeId })
      .from(visits)
      .where(and(eq(visits.id, visitId), eq(visits.userId, userId)))
      .limit(1);

    if (!visit || visit.placeId !== place.id) {
      return Response.json({ error: "Visit not found" }, { status: 404 });
    }
  }

  const [existing] = await db
    .select({ id: photos.id })
    .from(photos)
    .where(and(eq(photos.storageKey, key), eq(photos.userId, userId)))
    .limit(1);

  if (existing) {
    return Response.json({ photoId: existing.id });
  }

  let head;

  try {
    head = await headObject(key);
  } catch {
    return Response.json(
      { error: "Could not verify the uploaded file" },
      { status: 500 },
    );
  }

  if (!head) {
    return Response.json(
      { error: "Uploaded file not found" },
      { status: 400 },
    );
  }

  if (head.contentLength <= 0) {
    return Response.json({ error: "Empty file" }, { status: 400 });
  }

  if (head.contentLength > uploadedObjectLimits.maxBytes) {
    return Response.json({ error: "File is too large" }, { status: 413 });
  }

  const expectedType = contentTypeForKey(key);

  if (
    !expectedType ||
    !head.contentType ||
    !head.contentType.startsWith("image/")
  ) {
    return Response.json({ error: "Unsupported file type" }, { status: 415 });
  }

  const [photo] = await db
    .insert(photos)
    .values({
      userId,
      placeId: place.id,
      visitId: visitId ?? null,
      storageKey: key,
      width,
      height,
    })
    .returning({ id: photos.id });

  return Response.json({ photoId: photo.id }, { status: 201 });
}
