"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db";
import { photos, places, visits, wants } from "@/db/schema";
import { t } from "@/lib/i18n";
import { deleteObject } from "@/lib/storage";
import { canViewPlace } from "@/lib/places/access";
import { getSession } from "@/lib/session";
import {
  visitCreateSchema,
  visitUpdateSchema,
  type VisitCreateInput,
} from "@/lib/validation/visits";

export type CreateVisitResult =
  | { ok: true; visitId: string }
  | { ok: false; error: string };

const wantToggleSchema = z.object({
  placeId: z.string().uuid(),
  want: z.enum(["1", "0"]),
});

async function findVisiblePlace(userId: string, placeId: string) {
  const [place] = await db
    .select({ id: places.id, ownerId: places.ownerId })
    .from(places)
    .where(eq(places.id, placeId))
    .limit(1);

  if (!place || !canViewPlace(userId, place)) {
    return null;
  }

  return place;
}

function revalidatePlace(placeId: string) {
  revalidatePath(`/places/${placeId}`);
  revalidatePath("/profile");
  revalidatePath("/");
}

export async function toggleWantAction(formData: FormData): Promise<void> {
  const session = await getSession();

  if (!session?.user) {
    redirect("/login");
  }

  const parsed = wantToggleSchema.safeParse({
    placeId: formData.get("placeId"),
    want: formData.get("want"),
  });

  if (!parsed.success) {
    return;
  }

  const place = await findVisiblePlace(session.user.id, parsed.data.placeId);

  if (!place) {
    return;
  }

  if (parsed.data.want === "1") {
    await db
      .insert(wants)
      .values({ userId: session.user.id, placeId: place.id })
      .onConflictDoNothing();
  } else {
    await db
      .delete(wants)
      .where(
        and(
          eq(wants.userId, session.user.id),
          eq(wants.placeId, place.id),
        ),
      );
  }

  revalidatePlace(place.id);
}

export async function createVisitAction(
  input: VisitCreateInput,
): Promise<CreateVisitResult> {
  const session = await getSession();

  if (!session?.user) {
    return { ok: false, error: t.visits.errors.loginRequired };
  }

  const parsed = visitCreateSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: t.visits.errors.invalid };
  }

  const place = await findVisiblePlace(session.user.id, parsed.data.placeId);

  if (!place) {
    return { ok: false, error: t.visits.errors.placeNotFound };
  }

  const [visit] = await db
    .insert(visits)
    .values({
      userId: session.user.id,
      placeId: place.id,
      visitedOn: parsed.data.visitedOn,
      note: parsed.data.note,
    })
    .returning({ id: visits.id });

  revalidatePlace(place.id);

  return { ok: true, visitId: visit.id };
}

export async function updateVisitAction(
  visitId: string,
  formData: FormData,
): Promise<void> {
  const session = await getSession();

  if (!session?.user) {
    redirect("/login");
  }

  const parsed = visitUpdateSchema.safeParse({
    visitId,
    visitedOn: formData.get("visitedOn"),
    note: formData.get("note"),
  });

  if (!parsed.success) {
    return;
  }

  const [visit] = await db
    .select({ id: visits.id, placeId: visits.placeId })
    .from(visits)
    .where(
      and(eq(visits.id, parsed.data.visitId), eq(visits.userId, session.user.id)),
    )
    .limit(1);

  if (!visit) {
    return;
  }

  await db
    .update(visits)
    .set({
      visitedOn: parsed.data.visitedOn,
      note: parsed.data.note,
    })
    .where(eq(visits.id, visit.id));

  revalidatePlace(visit.placeId);
}

export async function deleteVisitAction(visitId: string): Promise<void> {
  const session = await getSession();

  if (!session?.user) {
    redirect("/login");
  }

  const parsedId = z.string().uuid().safeParse(visitId);

  if (!parsedId.success) {
    return;
  }

  const [visit] = await db
    .select({ id: visits.id, placeId: visits.placeId })
    .from(visits)
    .where(and(eq(visits.id, parsedId.data), eq(visits.userId, session.user.id)))
    .limit(1);

  if (!visit) {
    return;
  }

  const visitPhotos = await db
    .select({ id: photos.id, storageKey: photos.storageKey })
    .from(photos)
    .where(
      and(
        eq(photos.visitId, visit.id),
        eq(photos.userId, session.user.id),
      ),
    );

  for (const photo of visitPhotos) {
    try {
      await deleteObject(photo.storageKey);
    } catch {
      // A leftover object is harmless; the row below is what the UI reads.
    }
  }

  await db.delete(photos).where(eq(photos.visitId, visit.id));
  await db.delete(visits).where(eq(visits.id, visit.id));

  revalidatePlace(visit.placeId);
}
