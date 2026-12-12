"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db";
import { photos, places, user } from "@/db/schema";
import { t } from "@/lib/i18n";
import { ownsPlace } from "@/lib/places/access";
import { getSession } from "@/lib/session";
import { deleteObject } from "@/lib/storage";
import { handleSchema } from "@/lib/validation/auth";
import {
  ownPlaceCreateSchema,
  ownPlaceUpdateSchema,
  type OwnPlaceCreateInput,
  type OwnPlaceUpdateInput,
} from "@/lib/validation/places";

export type OwnPlaceResult =
  | { ok: true; placeId: string }
  | { ok: false; error: string };

function revalidateProfile(handle?: string | null) {
  revalidatePath("/profile");
  revalidatePath("/");

  if (handle) {
    revalidatePath(`/u/${handle}`);
  }
}

export async function createOwnPlaceAction(
  input: OwnPlaceCreateInput,
): Promise<OwnPlaceResult> {
  const session = await getSession();

  if (!session?.user) {
    return { ok: false, error: t.ownPlace.errors.loginRequired };
  }

  const parsed = ownPlaceCreateSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: t.ownPlace.errors.invalid };
  }

  const [place] = await db
    .insert(places)
    .values({
      ownerId: session.user.id,
      name: parsed.data.name,
      category: parsed.data.category,
      lat: parsed.data.lat,
      lng: parsed.data.lng,
      address: parsed.data.address,
      description: parsed.data.description,
      openingHours: parsed.data.openingHours,
      website: parsed.data.website,
      source: "own",
      license: "proprietary",
    })
    .returning({ id: places.id });

  revalidateProfile(session.user.handle);

  return { ok: true, placeId: place.id };
}

export async function updateOwnPlaceAction(
  input: OwnPlaceUpdateInput,
): Promise<OwnPlaceResult> {
  const session = await getSession();

  if (!session?.user) {
    return { ok: false, error: t.ownPlace.errors.loginRequired };
  }

  const parsed = ownPlaceUpdateSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: t.ownPlace.errors.invalid };
  }

  const [place] = await db
    .select({ id: places.id, ownerId: places.ownerId })
    .from(places)
    .where(eq(places.id, parsed.data.placeId))
    .limit(1);

  if (!place || !ownsPlace(session.user.id, place)) {
    return { ok: false, error: t.ownPlace.errors.notFound };
  }

  await db
    .update(places)
    .set({
      name: parsed.data.name,
      category: parsed.data.category,
      lat: parsed.data.lat,
      lng: parsed.data.lng,
      address: parsed.data.address,
      description: parsed.data.description,
      openingHours: parsed.data.openingHours,
      website: parsed.data.website,
    })
    .where(and(eq(places.id, place.id), eq(places.ownerId, session.user.id)));

  revalidatePath(`/places/${place.id}`);
  revalidateProfile(session.user.handle);

  return { ok: true, placeId: place.id };
}

export async function deleteOwnPlaceAction(placeId: string): Promise<void> {
  const session = await getSession();

  if (!session?.user) {
    redirect("/login");
  }

  const parsedId = z.string().uuid().safeParse(placeId);

  if (!parsedId.success) {
    return;
  }

  const [place] = await db
    .select({ id: places.id, ownerId: places.ownerId })
    .from(places)
    .where(eq(places.id, parsedId.data))
    .limit(1);

  if (!place || !ownsPlace(session.user.id, place)) {
    return;
  }

  const placePhotos = await db
    .select({ storageKey: photos.storageKey })
    .from(photos)
    .where(eq(photos.placeId, place.id));

  for (const photo of placePhotos) {
    try {
      await deleteObject(photo.storageKey);
    } catch {
      // The row still goes away; a leftover object is harmless.
    }
  }

  await db.delete(places).where(eq(places.id, place.id));

  revalidateProfile(session.user.handle);
  redirect("/profile");
}

const visibilitySchema = z.object({
  isPublic: z.enum(["1", "0"]),
});

export async function toggleProfileVisibilityAction(
  formData: FormData,
): Promise<void> {
  const session = await getSession();

  if (!session?.user) {
    redirect("/login");
  }

  const parsed = visibilitySchema.safeParse({
    isPublic: formData.get("isPublic"),
  });

  if (!parsed.success) {
    return;
  }

  await db
    .update(user)
    .set({ isPublic: parsed.data.isPublic === "1" })
    .where(eq(user.id, session.user.id));

  revalidateProfile(session.user.handle);
}

export type HandleFormState = {
  error?: string;
  ok?: boolean;
};

export async function updateHandleAction(
  _prevState: HandleFormState,
  formData: FormData,
): Promise<HandleFormState> {
  const session = await getSession();

  if (!session?.user) {
    redirect("/login");
  }

  const parsed = handleSchema.safeParse(formData.get("handle"));

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? t.validation.generic,
    };
  }

  const [taken] = await db
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.handle, parsed.data), ne(user.id, session.user.id)))
    .limit(1);

  if (taken) {
    return { error: t.validation.handleTaken };
  }

  await db
    .update(user)
    .set({ handle: parsed.data })
    .where(eq(user.id, session.user.id));

  revalidateProfile(parsed.data);

  return { ok: true };
}
