import Link from "next/link";

import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/session";
import { t } from "@/lib/i18n";

export default async function HomePage() {
  const session = await getSession();

  return (
    <section className="mx-auto grid w-full max-w-5xl flex-1 content-center gap-10 px-4 py-16 md:py-24">
      <div className="max-w-2xl">
        <p className="mb-4 font-mono text-xs uppercase tracking-widest text-muted-foreground">
          Chișinău · atlas personal
        </p>
        <h1 className="font-heading text-4xl font-semibold leading-[1.05] tracking-tight text-balance sm:text-5xl md:text-6xl">
          {t.home.title}
        </h1>
        <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          {t.home.subtitle}
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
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

      <div className="grid gap-px overflow-hidden rounded-xl border border-border/60 bg-border/60 sm:grid-cols-3">
        {[
          t.home.upcomingMap,
          t.home.upcomingVisits,
          t.home.upcomingPublic,
        ].map((item) => (
          <div key={item} className="bg-background p-5">
            <span className="mt-6 block text-sm text-muted-foreground">{item}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
