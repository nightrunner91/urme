import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, Globe, Pencil, Trash2 } from "lucide-react";
import { and, asc, eq, isNull } from "drizzle-orm";
import { z } from "zod";

import { Seal } from "@/components/brand/seal";
import { PhotoPlate } from "@/components/place/photo-plate";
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
  const coordinates = `${place.lat.toFixed(4)}, ${place.lng.toFixed(4)}`;
  const meta = [t.categoryOne[place.category], place.address]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="pb-16">
      <div className="relative h-[46svh] min-h-[280px] w-full overflow-hidden bg-[#e6dfcf] md:h-[56svh] md:min-h-[400px] md:max-h-[640px]">
        {cover ? (
          <Image
            src={`/media/${cover.storageKey}`}
            alt={title}
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        ) : (
          <PhotoPlate
            category={place.category}
            coordinates={coordinates}
            label={t.place.noPhoto}
          />
        )}

        <Link
          href="/"
          className="absolute left-4 top-4 inline-flex min-h-11 items-center gap-2 border border-border/70 bg-background/95 px-3 text-sm backdrop-blur-sm transition-colors hover:bg-background md:left-6 md:top-6"
        >
          <ArrowLeft aria-hidden className="size-4" />
          {t.place.backToMap}
        </Link>
      </div>

      <div className="mx-auto w-full max-w-[1180px] px-5 lg:px-8">
        <header className="relative z-10 -mt-10 grid gap-6 border-b border-border/70 bg-background px-5 pb-7 pt-6 md:-mt-14 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-10 md:px-8 md:pb-8 md:pt-8">
          <div>
            <p className="label-mono">
              {isOwnPlace ? `${t.profile.ownBadge} · ${meta}` : meta}
            </p>
            <h1 className="mt-2.5 max-w-[26ch] font-heading text-[clamp(2rem,4vw,3.5rem)] leading-[1.02] tracking-[-0.03em] text-balance">
              {title}
            </h1>
            {place.nameRu && place.nameRu !== place.name ? (
              <p className="mt-1.5 text-sm text-muted-foreground">
                {place.name}
              </p>
            ) : null}
          </div>

          <div className="flex items-end gap-5 md:flex-col md:items-end">
            <Seal
              category={place.category}
              state={status}
              size={76}
              className="md:mb-1"
            />
            <span className="font-mono text-[10px] tracking-[0.08em] text-muted-foreground">
              {coordinates}
            </span>
          </div>
        </header>

        <section className="mt-0 flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-border/70 py-5">
          {session?.user && userId ? (
            <>
              <form action={toggleWantAction}>
                <input type="hidden" name="placeId" value={place.id} />
                <input
                  type="hidden"
                  name="want"
                  value={hasWant ? "0" : "1"}
                />
                <Button
                  type="submit"
                  variant="outline"
                  className={
                    hasWant
                      ? "border-[var(--stamp)]/45 text-[var(--stamp)]"
                      : undefined
                  }
                >
                  {hasWant ? t.visits.wantRemove : t.visits.wantAdd}
                </Button>
              </form>

              <Button asChild>
                <a href="#visit">{t.visits.markVisit}</a>
              </Button>

              <p className="ml-auto flex items-baseline gap-2">
                <span className="label-mono">{t.visits.statusLabel}</span>
                <span className="font-heading text-base">
                  {t.status[status]}
                </span>
              </p>
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                {t.place.loginToMark}
              </p>
              <Button asChild size="sm">
                <Link href="/login">{t.nav.login}</Link>
              </Button>
            </>
          )}
        </section>

        <div className="mt-8 grid gap-12 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-14">
          <div className="grid gap-10">
            {place.description ? (
              <section className="grid gap-3">
                <h2 className="font-heading text-xl">{t.place.aboutTitle}</h2>
                <p className="drop-cap prose-note max-w-[62ch] text-foreground/90">
                  {place.description}
                </p>
              </section>
            ) : null}

            {extraPhotos.length > 0 ? (
              <ul className="grid grid-cols-3 gap-2">
                {extraPhotos.map((photo) => (
                  <li
                    key={photo.id}
                    className="relative aspect-[4/3] overflow-hidden bg-muted"
                  >
                    <Image
                      src={`/media/${photo.storageKey}`}
                      alt={title}
                      fill
                      sizes="(max-width: 768px) 33vw, 280px"
                      className="object-cover"
                    />
                  </li>
                ))}
              </ul>
            ) : null}

            {session?.user && userId ? (
              <>
                <VisitComposer
                  placeId={place.id}
                  storageEnabled={isStorageConfigured()}
                />
                <VisitJournal visits={visits} category={place.category} />
              </>
            ) : null}

            {isOwnPlace && userId && ownsPlace(userId, place) ? (
              <details className="border-t border-border/70 pt-2">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
                  <Pencil aria-hidden className="size-4" />
                  {t.profile.editOwnPlace}
                </summary>
                <div className="grid gap-5 pt-4">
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
                    className="grid gap-2 border border-destructive/30 p-4"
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
            ) : null}
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <h2 className="label-mono border-b border-border/70 pb-2">
              {t.place.factsTitle}
            </h2>

            <dl className="mt-1">
              {place.openingHours ? (
                <div className="fact-row">
                  <dt className="label-mono flex items-center gap-1.5 pt-0.5">
                    <Clock aria-hidden className="size-3.5" />
                    {t.place.hoursLabel}
                  </dt>
                  <dd className="text-sm">{place.openingHours}</dd>
                </div>
              ) : null}

              {place.website ? (
                <div className="fact-row">
                  <dt className="label-mono flex items-center gap-1.5 pt-0.5">
                    <Globe aria-hidden className="size-3.5" />
                    {t.place.websiteLabel}
                  </dt>
                  <dd className="text-sm">
                    <a
                      href={place.website}
                      rel="noreferrer noopener"
                      target="_blank"
                      className="hairline-link"
                    >
                      {new URL(place.website).hostname}
                    </a>
                  </dd>
                </div>
              ) : null}

              {place.address ? (
                <div className="fact-row">
                  <dt className="label-mono pt-0.5">
                    {t.place.addressLabel}
                  </dt>
                  <dd className="text-sm">{place.address}</dd>
                </div>
              ) : null}

              <div className="fact-row">
                <dt className="label-mono pt-0.5">{t.place.sourceLabel}</dt>
                <dd className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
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
                          className="hairline-link text-muted-foreground"
                        >
                          Wikidata
                        </a>
                      ) : null}
                    </>
                  )}
                </dd>
              </div>

              {cover?.attribution ? (
                <div className="fact-row">
                  <dt className="label-mono pt-0.5">{t.place.photoCredit}</dt>
                  <dd className="text-xs leading-relaxed text-muted-foreground">
                    {cover.attribution}
                    {cover.sourceUrl ? (
                      <>
                        {" · "}
                        <a
                          href={cover.sourceUrl}
                          rel="noreferrer noopener"
                          target="_blank"
                          className="hairline-link"
                        >
                          {t.common.fileLink}
                        </a>
                      </>
                    ) : null}
                  </dd>
                </div>
              ) : null}
            </dl>
          </aside>
        </div>
      </div>
    </article>
  );
}
