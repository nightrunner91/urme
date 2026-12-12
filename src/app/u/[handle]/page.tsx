import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin } from "lucide-react";

import { Seal } from "@/components/brand/seal";
import { PlaceMap } from "@/components/map/place-map";
import { PlaceCard } from "@/components/place/place-card";
import { ShareLink } from "@/components/profile/share-link";
import { t } from "@/lib/i18n";
import { formatDate } from "@/lib/format/date";
import { getPublicProfile } from "@/lib/places/profile-query";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: PageProps<"/u/[handle]">): Promise<Metadata> {
  const { handle } = await params;
  const profile = await getPublicProfile(handle);

  if (!profile) {
    return { title: t.publicProfile.notFoundTitle };
  }

  return {
    title: profile.identity.name,
    description: `${t.publicProfile.title} · ${profile.identity.name}`,
  };
}

export default async function PublicProfilePage({
  params,
}: PageProps<"/u/[handle]">) {
  const { handle } = await params;
  const profile = await getPublicProfile(handle);

  if (!profile) {
    notFound();
  }

  const { identity, stats, places, wants, ownPlaces, visits } = profile;
  const isEmpty = places.length === 0;

  const statCards: { label: string; value: number }[] = [
    { label: t.profile.stats.places, value: stats.placesVisited },
    { label: t.profile.stats.visits, value: stats.visits },
    { label: t.profile.stats.wants, value: stats.wants },
    { label: t.profile.stats.photos, value: stats.photos },
  ];

  return (
    <article className="mx-auto w-full max-w-[1320px] px-5 py-10 lg:px-8 lg:py-14">
      <header className="grid gap-8">
        <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-6">
          <div>
            <p className="label-mono">
              {t.publicProfile.title} · @{identity.handle}
            </p>
            <h1 className="mt-3 font-heading text-[clamp(2.2rem,4.6vw,4rem)] leading-[1] tracking-[-0.03em]">
              {identity.name}
            </h1>
            <p className="mt-4 max-w-md text-sm text-muted-foreground">
              {t.publicProfile.shareHint}
            </p>
          </div>

          <ShareLink
            label={t.publicProfile.share}
            copied={t.publicProfile.shareCopied}
          />
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-7 border-y border-border/70 py-6 sm:grid-cols-4">
          {statCards.map((card) => (
            <div key={card.label}>
              <dt className="label-mono">{card.label}</dt>
              <dd className="mt-1.5 font-heading text-[2.1rem] leading-none tabular-nums">
                {card.value}
              </dd>
            </div>
          ))}
        </dl>
      </header>

      {isEmpty ? (
        <p className="mt-10 text-sm text-muted-foreground">
          {t.publicProfile.empty}
        </p>
      ) : (
        <PlaceMap
          places={places}
          ariaLabel={t.publicProfile.mapLabel}
          fitToPlaces
          className="mt-10 h-[48svh] min-h-[340px] border border-border/70"
        />
      )}

      {visits.length > 0 ? (
        <section className="mt-12 grid gap-4">
          <h2 className="font-heading text-2xl">{t.publicProfile.visitedTitle}</h2>

          <ol className="grid">
            {visits.map((visit) => (
              <li
                key={visit.id}
                className="grid gap-4 border-t border-border/70 py-6 md:grid-cols-[7rem_minmax(0,1fr)] md:gap-8"
              >
                <div className="flex items-start gap-3 md:flex-col md:gap-2">
                  <Seal
                    category={visit.category}
                    state="visited"
                    size={44}
                  />
                  <time
                    dateTime={visit.visitedOn}
                    className="label-mono pt-1 md:pt-0"
                  >
                    {formatDate(visit.visitedOn)}
                  </time>
                </div>

                <div className="grid gap-2">
                  {visit.placeIsCatalog ? (
                    <Link
                      href={`/places/${visit.placeId}`}
                      className="w-fit font-heading text-lg leading-snug hover:text-[var(--stamp)]"
                    >
                      {visit.placeName}
                    </Link>
                  ) : (
                    <span className="font-heading text-lg leading-snug">
                      {visit.placeName}
                    </span>
                  )}

                  <p className="whitespace-pre-line text-[15px] leading-relaxed text-foreground/90">
                    {visit.note ?? t.publicProfile.withoutNote}
                  </p>

                  {visit.photos.length > 0 ? (
                    <ul className="flex flex-wrap gap-2 pt-1">
                      {visit.photos.map((photo) => (
                        <li key={photo.id}>
                          <Image
                            src={`/media/${photo.storageKey}`}
                            alt={t.publicProfile.photoAlt}
                            width={photo.width}
                            height={photo.height}
                            sizes="240px"
                            className="h-36 w-auto border border-border/60 object-cover"
                          />
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {wants.length > 0 ? (
        <section className="mt-12 grid gap-4">
          <h2 className="font-heading text-2xl">{t.publicProfile.wantsTitle}</h2>

          <ul className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {wants.map((place) => (
              <PlaceCard
                key={place.id}
                place={place}
                href={place.isOwn ? null : `/places/${place.id}`}
              />
            ))}
          </ul>
        </section>
      ) : null}

      {ownPlaces.length > 0 ? (
        <section className="mt-12 grid gap-4">
          <h2 className="font-heading text-2xl">
            {t.publicProfile.ownPlacesTitle}
          </h2>

          <ul>
            {ownPlaces.map((place) => (
              <li
                key={place.id}
                className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-border/70 py-3"
              >
                <span className="font-heading text-lg">{place.name}</span>
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin aria-hidden className="size-3.5 shrink-0" />
                  {[t.categoryOne[place.category], place.address]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}
