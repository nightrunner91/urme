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
    <article className="mx-auto w-full max-w-[1180px] px-5 py-12 lg:px-8 lg:py-16">
      <header className="grid gap-8 border-b border-border/70 pb-10 md:grid-cols-[16rem_minmax(0,1fr)] md:gap-12">
        <p className="label-mono pt-2">{t.attribution.colophon}</p>

        <div className="grid max-w-2xl gap-4">
          <h1 className="font-heading text-[clamp(2rem,4vw,3rem)] leading-[1.03] tracking-[-0.03em]">
            {t.attribution.title}
          </h1>
          <p className="text-[15px] leading-relaxed text-muted-foreground">
            {t.attribution.intro}
          </p>
        </div>
      </header>

      <div className="grid gap-12 py-10 md:grid-cols-[16rem_minmax(0,1fr)] md:gap-12">
        <aside className="grid content-start gap-5">
          <h2 className="label-mono">{t.attribution.sourcesTitle}</h2>
          <div className="grid gap-3 text-sm leading-relaxed text-muted-foreground">
            <p>{t.attribution.wikidataText}</p>
            <p>{t.attribution.osmText}</p>
            <p>{t.attribution.commonsText}</p>
            <p>{t.attribution.ownText}</p>
          </div>

          <div className="mt-4 border-t border-border/70 pt-4">
            <h2 className="label-mono">{t.attribution.userPhotosTitle}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {t.attribution.userPhotosText}
            </p>
          </div>
        </aside>

        <section className="grid content-start gap-4">
          <h2 className="font-heading text-xl">{t.attribution.catalogTitle}</h2>

          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t.attribution.noPhotos}
            </p>
          ) : (
            <ol>
              {rows.map((row, index) => (
                <li
                  key={row.id}
                  className="grid gap-2 border-t border-border/70 py-4 text-sm sm:grid-cols-[2.5rem_minmax(0,1fr)_auto] sm:items-baseline sm:gap-4"
                >
                  <span className="font-mono text-[10px] tracking-[0.08em] text-muted-foreground">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <div className="grid gap-1">
                    <Link
                      href={`/places/${row.placeId}`}
                      className="font-heading text-base hover:text-[var(--stamp)]"
                    >
                      {row.placeName ?? "—"}
                    </Link>
                    <span className="text-xs leading-relaxed text-muted-foreground">
                      {row.attribution}
                    </span>
                    {row.sourceUrl ? (
                      <a
                        href={row.sourceUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="hairline-link w-fit text-xs"
                      >
                        {t.common.fileLink}
                      </a>
                    ) : null}
                  </div>

                  <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground sm:text-right">
                    {row.license ?? "—"}
                  </span>
                </li>
              ))}
            </ol>
          )}

          <p className="label-mono border-t border-border/70 pt-4">
            {t.attribution.photoAuthor} · {t.attribution.photoLicense}
          </p>
        </section>
      </div>
    </article>
  );
}
