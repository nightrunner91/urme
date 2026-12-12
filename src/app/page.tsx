import Link from "next/link";

import { CatalogMap } from "@/components/map/catalog-map";
import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/session";
import { t } from "@/lib/i18n";

export default async function HomePage() {
  const session = await getSession();

  return (
    <>
      <section className="mx-auto grid w-full max-w-5xl gap-6 px-4 pb-8 pt-10 md:pt-14">
        <div className="max-w-2xl">
          <p className="mb-3 font-mono text-xs uppercase tracking-widest text-muted-foreground">
            {t.home.eyebrow}
          </p>
          <h1 className="font-heading text-3xl font-semibold leading-[1.05] tracking-tight text-balance sm:text-4xl md:text-5xl">
            {t.home.title}
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
            {t.home.subtitle}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {session?.user ? (
              <Button asChild size="lg">
                <Link href="/profile">{t.nav.profile}</Link>
              </Button>
            ) : (
              <>
                <Button asChild size="lg">
                  <Link href="/register">{t.home.primaryCta}</Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/login">{t.home.secondaryCta}</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-5xl px-4 pb-14">
        <div className="mb-4 flex flex-col gap-1">
          <h2 className="font-heading text-lg font-semibold tracking-tight">
            {t.home.catalogTitle}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t.home.catalogSubtitle}
          </p>
        </div>

        <CatalogMap isAuthenticated={Boolean(session?.user)} />

        {!session?.user ? (
          <p className="mt-3 text-xs text-muted-foreground">
            {t.home.guestHint}
          </p>
        ) : null}
      </section>
    </>
  );
}
