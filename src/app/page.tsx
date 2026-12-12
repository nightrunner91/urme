import Link from "next/link";

import { CatalogExplorer } from "@/components/map/catalog-explorer";
import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/session";
import { t } from "@/lib/i18n";

export default async function HomePage() {
  const session = await getSession();

  return (
    <>
      <section className="border-b border-border/70">
        <div className="mx-auto w-full max-w-[1440px] px-5 pb-9 pt-10 lg:px-8 lg:pb-12 lg:pt-14">
          <p className="label-mono">{t.home.eyebrow}</p>

          <div className="mt-5 grid gap-7 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.85fr)] lg:items-end lg:gap-12">
            <h1 className="max-w-[16ch] font-heading text-[clamp(2.7rem,5.4vw,4.9rem)] leading-[0.96] tracking-[-0.035em] text-balance">
              {t.home.title}
            </h1>

            <div className="max-w-md lg:pb-1.5">
              <p className="text-[17px] leading-relaxed text-muted-foreground">
                {t.home.subtitle}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                {session?.user ? (
                  <Button asChild size="lg">
                    <Link href="/profile">{t.nav.profile}</Link>
                  </Button>
                ) : (
                  <>
                    <Button asChild size="lg">
                      <Link href="/register">{t.home.primaryCta}</Link>
                    </Button>
                    <Link
                      href="/login"
                      className="hairline-link text-[15px] font-medium"
                    >
                      {t.home.secondaryCta}
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <CatalogExplorer isAuthenticated={Boolean(session?.user)} />
    </>
  );
}
