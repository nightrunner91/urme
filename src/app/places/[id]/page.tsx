import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, Globe, MapPin, Pencil, Trash2 } from "lucide-react";
import { and, asc, eq, isNull } from "drizzle-orm";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { OwnPlaceForm } from "@/components/profile/own-place-form";
import { VisitComposer } from "@/components/place/visit-composer";
import { VisitJournal } from "@/components/place/visit-journal";
import { db } from "@/db";
import { photos, places } from "@/db/schema";
import { deleteOwnPlaceAction } from "@/lib/actions/places";
import { toggleWantAction } from "@/lib/actions/visits";
import { t } from "@/lib/i18n";
import { canViewPlace, ownsPlace } from "@/lib/places/access";
import { getPlaceMarks, listPlaceVisits } from "@/lib/places/marks";
import type { VisitWithPhotos } from "@/lib/places/marks";
import { derivePlaceStatus } from "@/lib/places/status";
import type { PlaceMarks } from "@/lib/places/status";
import { getSession } from "@/lib/session";
import { isStorageConfigured } from "@/lib/storage";

const idSchema = z.string().uuid();

async function loadPlace(id: string, userId: string | null) {
  if (!idSchema.safeParse(id).success) {
    return null;
  }

  const [place] = await db
    .select()
    .from(places)
    .where(eq(places.id, id))
    .limit(1);

  if (!place || !canViewPlace(userId, place)) {
    return null;
  }

  // Only curated photos belong on the public place page; user uploads stay in
  // the author's journal.
  const placePhotos = await db
    .select({
      id: photos.id,
      storageKey: photos.storageKey,
      width: photos.width,
      height: photos.height,
      attribution: photos.attribution,
      sourceUrl: photos.sourceUrl,
    })
    .from(photos)
    .where(and(eq(photos.placeId, place.id), isNull(photos.userId)))
    .orderBy(asc(photos.createdAt));

  return { place, photos: placePhotos };
}

export async function generateMetadata({
  params,
}: PageProps<"/places/[id]">): Promise<Metadata> {
  const { id } = await params;
  const session = await getSession();
  const data = await loadPlace(id, session?.user?.id ?? null);

  if (!data) {
    return { title: t.place.notFoundTitle };
  }

  const name = data.place.nameRu ?? data.place.name;

  return {
    title: name,
    description: data.place.description ?? undefined,
  };
}

export default async function PlacePage({ params }: PageProps<"/places/[id]">) {
  const { id } = await params;
  const session = await getSession();
  const userId = session?.user?.id ?? null;
  const data = await loadPlace(id, userId);

  if (!data) {
    notFound();
  }

  const { place, photos: placePhotos } = data;
  const isOwnPlace = place.ownerId !== null;
  const [marks, visits]: [PlaceMarks, VisitWithPhotos[]] = userId
    ? await Promise.all([
        getPlaceMarks(userId, place.id),
        listPlaceVisits(userId, place.id),
      ])
    : [{ hasVisits: false, hasWant: false }, []];
  const status = derivePlaceStatus(marks);
  const hasWant = marks.hasWant;

  const title = place.nameRu ?? place.name;
  const cover = placePhotos[0];
  const extraPhotos = placePhotos.slice(1, 4);

  return (
    <article className="mx-auto grid w-full max-w-4xl gap-8 px-4 py-8 md:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/">
            <ArrowLeft aria-hidden />
            {t.place.backToMap}
          </Link>
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          {isOwnPlace ? (
            <span className="rounded-full border border-border/70 bg-muted px-3 py-1 text-xs text-muted-foreground">
              {t.profile.ownBadge}
            </span>
          ) : null}
          <span className="rounded-full border border-border/70 px-3 py-1 text-xs text-muted-foreground">
            {t.categoryOne[place.category]}
          </span>
        </div>
      </div>

      <header className="grid gap-3">
        <h1 className="font-heading text-3xl font-semibold leading-tight tracking-tight text-balance sm:text-4xl">
          {title}
        </h1>
        {place.nameRu && place.nameRu !== place.name ? (
          <p className="text-sm text-muted-foreground">{place.name}</p>
        ) : null}
        {place.address ? (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin aria-hidden className="size-4 shrink-0" />
            {place.address}
          </p>
        ) : null}
      </header>

      {cover ? (
        <figure className="grid gap-2">
          <div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-muted">
            <Image
              src={`/media/${cover.storageKey}`}
              alt={title}
              fill
              priority
              sizes="(max-width: 896px) 100vw, 896px"
              className="object-cover"
            />
          </div>
          <figcaption className="text-xs text-muted-foreground">
            {t.place.photoLabel}: {cover.attribution}
            {cover.sourceUrl ? (
              <>
                {" · "}
                <a
                  href={cover.sourceUrl}
                  rel="noreferrer noopener"
                  target="_blank"
                  className="underline underline-offset-2 hover:text-foreground"
                >
                  {t.common.fileLink}
                </a>
              </>
            ) : null}
          </figcaption>
        </figure>
      ) : (
        <div className="grid aspect-[16/9] place-items-center rounded-xl border border-dashed border-border/70 text-sm text-muted-foreground">
          {t.place.noPhoto}
        </div>
      )}

      {extraPhotos.length > 0 ? (
        <div className="grid grid-cols-3 gap-2">
          {extraPhotos.map((photo) => (
            <div
              key={photo.id}
              className="relative aspect-[4/3] overflow-hidden rounded-lg bg-muted"
            >
              <Image
                src={`/media/${photo.storageKey}`}
                alt={title}
                fill
                sizes="(max-width: 896px) 33vw, 300px"
                className="object-cover"
              />
            </div>
          ))}
        </div>
      ) : null}

      <section className="grid gap-4">
        <h2 className="font-heading text-lg font-semibold tracking-tight">
          {t.place.aboutTitle}
        </h2>
        {place.description ? (
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
            {place.description}
          </p>
        ) : null}

        <dl className="grid gap-2 text-sm">
          {place.openingHours ? (
            <div className="flex items-start gap-2">
              <dt className="flex items-center gap-1.5 text-muted-foreground">
                <Clock aria-hidden className="size-4" />
                {t.place.hoursLabel}
              </dt>
              <dd>{place.openingHours}</dd>
            </div>
          ) : null}
          {place.website ? (
            <div className="flex items-start gap-2">
              <dt className="flex items-center gap-1.5 text-muted-foreground">
                <Globe aria-hidden className="size-4" />
                {t.place.websiteLabel}
              </dt>
              <dd>
                <a
                  href={place.website}
                  rel="noreferrer noopener"
                  target="_blank"
                  className="underline underline-offset-2 hover:text-foreground"
                >
                  {new URL(place.website).hostname}
                </a>
              </dd>
            </div>
          ) : null}
          <div className="flex items-start gap-2">
            <dt className="text-muted-foreground">{t.place.sourceLabel}</dt>
            <dd className="flex flex-wrap items-center gap-1.5">
              {isOwnPlace ? (
                <span>{t.profile.ownBadge}</span>
              ) : (
                <>
                  <span>{place.license}</span>
                  {place.sourceUrl ? (
                    <a
                      href={place.sourceUrl}
                      rel="noreferrer noopener"
                      target="_blank"
                      className="underline underline-offset-2 hover:text-foreground"
                    >
                      Wikidata
                    </a>
                  ) : null}
                </>
              )}
            </dd>
          </div>
        </dl>
      </section>

      {isOwnPlace && userId && ownsPlace(userId, place) ? (
        <section className="grid gap-3">
          <details className="rounded-xl border border-border/60 bg-card">
            <summary className="flex cursor-pointer list-none items-center gap-2 p-4 text-sm font-medium [&::-webkit-details-marker]:hidden">
              <Pencil aria-hidden className="size-4" />
              {t.profile.editOwnPlace}
            </summary>
            <div className="grid gap-3 border-t border-border/60 p-4">
              <OwnPlaceForm
                mode="edit"
                place={{
                  id: place.id,
                  name: place.name,
                  category: place.category,
                  address: place.address,
                  description: place.description,
                  openingHours: place.openingHours,
                  website: place.website,
                  lat: place.lat,
                  lng: place.lng,
                }}
              />

              <form
                action={deleteOwnPlaceAction.bind(null, place.id)}
                className="grid gap-2 rounded-xl border border-destructive/30 p-4"
              >
                <p className="text-xs text-muted-foreground">
                  {t.ownPlace.deleteHint}
                </p>
                <div>
                  <Button type="submit" variant="destructive" size="sm">
                    <Trash2 aria-hidden />
                    {t.ownPlace.delete}
                  </Button>
                </div>
              </form>
            </div>
          </details>
        </section>
      ) : null}

      {session?.user && userId ? (
        <>
          <section className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-card p-4">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  {t.visits.statusLabel}
                </p>
                <p className="font-heading text-sm font-semibold">
                  {t.status[status]}
                </p>
              </div>

              <form action={toggleWantAction}>
                <input type="hidden" name="placeId" value={place.id} />
                <input
                  type="hidden"
                  name="want"
                  value={hasWant ? "0" : "1"}
                />
                <Button type="submit" variant="outline" size="sm">
                  {hasWant ? t.visits.wantRemove : t.visits.wantAdd}
                </Button>
              </form>
            </div>
          </section>

          <VisitComposer
            placeId={place.id}
            storageEnabled={isStorageConfigured()}
          />

          <VisitJournal visits={visits} />
        </>
      ) : (
        <section className="grid gap-2 rounded-xl border border-border/60 bg-card p-4">
          <p className="text-sm text-muted-foreground">{t.place.loginToMark}</p>
          <div>
            <Button asChild size="sm">
              <Link href="/login">{t.nav.login}</Link>
            </Button>
          </div>
        </section>
      )}
    </article>
  );
}
