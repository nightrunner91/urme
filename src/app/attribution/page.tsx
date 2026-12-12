import type { Metadata } from "next";
import Link from "next/link";
import { eq, isNull } from "drizzle-orm";

import { db } from "@/db";
import { photos, places } from "@/db/schema";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: t.attribution.title,
};

export default async function AttributionPage() {
  const rows = await db
    .select({
      id: photos.id,
      attribution: photos.attribution,
      license: photos.license,
      sourceUrl: photos.sourceUrl,
      placeName: places.nameRu,
      placeId: places.id,
    })
    .from(photos)
    .innerJoin(places, eq(photos.placeId, places.id))
    .where(isNull(photos.userId))
    .orderBy(places.name);

  return (
    <article className="mx-auto grid w-full max-w-3xl gap-8 px-4 py-10">
      <header className="grid gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          {t.attribution.title}
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {t.attribution.intro}
        </p>
      </header>

      <section className="grid gap-3">
        <h2 className="font-heading text-lg font-semibold">
          {t.attribution.catalogTitle}
        </h2>

        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t.attribution.noPhotos}
          </p>
        ) : (
          <ul className="grid gap-px overflow-hidden rounded-xl border border-border/60 bg-border/60">
            {rows.map((row) => (
              <li key={row.id} className="bg-background p-4 text-sm">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <Link
                    href={`/places/${row.placeId}`}
                    className="font-medium hover:underline"
                  >
                    {row.placeName ?? "—"}
                  </Link>
                  <span className="text-xs text-muted-foreground">
                    {t.attribution.photoLicense}: {row.license ?? "—"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {row.attribution}
                </p>
                {row.sourceUrl ? (
                  <a
                    href={row.sourceUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="mt-1 inline-block text-xs underline underline-offset-2 hover:text-foreground"
                  >
                    {t.common.fileLink}
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-3 text-sm text-muted-foreground">
        <p>{t.attribution.wikidataText}</p>
        <p>{t.attribution.osmText}</p>
        <p>{t.attribution.commonsText}</p>
        <p>{t.attribution.ownText}</p>
      </section>

      <section className="grid gap-3">
        <h2 className="font-heading text-lg font-semibold">
          {t.attribution.userPhotosTitle}
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t.attribution.userPhotosText}
        </p>
      </section>
    </article>
  );
}
