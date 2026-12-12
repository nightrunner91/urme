import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin } from "lucide-react";

import { PlaceMap } from "@/components/map/place-map";
import { Card, CardContent } from "@/components/ui/card";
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
    description: t.publicProfile.metaDescription,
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
    <article className="mx-auto grid w-full max-w-5xl gap-8 px-4 py-10">
      <header className="grid gap-3">
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
          {t.publicProfile.title}
        </p>
        <div className="flex flex-wrap items-baseline gap-3">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">
            {identity.name}
          </h1>
          <span className="text-sm text-muted-foreground">
            @{identity.handle}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {statCards.map((card) => (
            <Card key={card.label} size="sm">
              <CardContent className="grid gap-1">
                <span className="text-xs text-muted-foreground">
                  {card.label}
                </span>
                <span className="font-heading text-2xl font-semibold tabular-nums">
                  {card.value}
                </span>
              </CardContent>
            </Card>
          ))}
        </div>
      </header>

      {isEmpty ? (
        <p className="rounded-xl border border-dashed border-border/70 p-6 text-sm text-muted-foreground">
          {t.publicProfile.empty}
        </p>
      ) : (
        <PlaceMap
          places={places}
          ariaLabel={t.publicProfile.mapLabel}
          className="h-[48vh] min-h-[340px]"
        />
      )}

      {visits.length > 0 ? (
        <section className="grid gap-3">
          <h2 className="font-heading text-lg font-semibold tracking-tight">
            {t.publicProfile.visitedTitle}
          </h2>

          <ol className="grid gap-3">
            {visits.map((visit) => (
              <li
                key={visit.id}
                className="grid gap-2 rounded-xl border border-border/60 bg-card p-4"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="grid gap-0.5">
                    {visit.placeIsCatalog ? (
                      <Link
                        href={`/places/${visit.placeId}`}
                        className="font-heading text-sm font-semibold leading-snug hover:underline"
                      >
                        {visit.placeName}
                      </Link>
                    ) : (
                      <span className="font-heading text-sm font-semibold leading-snug">
                        {visit.placeName}
                      </span>
                    )}
                    <span className="text-xs text-muted-foreground">
                      {t.categoryOne[visit.category]}
                    </span>
                  </div>

                  <time
                    dateTime={visit.visitedOn}
                    className="text-xs text-muted-foreground"
                  >
                    {formatDate(visit.visitedOn)}
                  </time>
                </div>

                <p className="whitespace-pre-line text-sm leading-relaxed">
                  {visit.note ?? t.publicProfile.withoutNote}
                </p>

                {visit.photos.length > 0 ? (
                  <ul className="flex flex-wrap gap-2">
                    {visit.photos.map((photo) => (
                      <li key={photo.id}>
                        <Image
                          src={`/media/${photo.storageKey}`}
                          alt={t.publicProfile.photoAlt}
                          width={photo.width}
                          height={photo.height}
                          sizes="240px"
                          className="h-32 w-auto rounded-lg border border-border/60 object-cover"
                        />
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {wants.length > 0 ? (
        <section className="grid gap-3">
          <h2 className="font-heading text-lg font-semibold tracking-tight">
            {t.publicProfile.wantsTitle}
          </h2>

          <ul className="grid gap-px overflow-hidden rounded-xl border border-border/60 bg-border/60 sm:grid-cols-2 lg:grid-cols-3">
            {wants.map((place) => (
              <li key={place.id} className="bg-background p-4">
                <p className="font-heading text-sm font-semibold leading-snug">
                  {place.nameRu ?? place.name}
                </p>
                <p className="mt-1 flex items-start gap-1 text-xs text-muted-foreground">
                  {place.address ? (
                    <>
                      <MapPin aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                      {place.address}
                    </>
                  ) : (
                    t.categoryOne[place.category]
                  )}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {ownPlaces.length > 0 ? (
        <section className="grid gap-3">
          <h2 className="font-heading text-lg font-semibold tracking-tight">
            {t.publicProfile.ownPlacesTitle}
          </h2>

          <ul className="grid gap-2 text-sm">
            {ownPlaces.map((place) => (
              <li
                key={place.id}
                className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-border/60 px-4 py-3"
              >
                <span className="font-medium">{place.name}</span>
                <span className="text-xs text-muted-foreground">
                  {t.categoryOne[place.category]}
                  {place.address ? ` · ${place.address}` : ""}
                  {" · "}
                  {t.publicProfile.visitCount.replace(
                    "{count}",
                    String(place.visitCount),
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}
