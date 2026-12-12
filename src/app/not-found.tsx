import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: t.notFound.title,
};

export default function NotFound() {
  return (
    <section className="mx-auto flex w-full max-w-[1180px] flex-1 items-center px-5 py-16 lg:px-8">
      <div className="grid w-full items-center gap-10 md:grid-cols-[18rem_minmax(0,1fr)]">
        <div
          aria-hidden
          className="relative grid size-56 place-items-center rounded-full border border-[var(--stamp)]/45 text-[var(--stamp)] md:size-64"
        >
          <span className="absolute inset-3 rounded-full border border-dashed border-[var(--stamp)]/30" />
          <span className="font-heading text-6xl tabular-nums md:text-7xl">
            404
          </span>
          <span className="label-mono absolute bottom-12 text-[var(--stamp)]/70">
            {t.common.city}
          </span>
        </div>

        <div className="grid gap-5">
          <p className="label-mono">404 · {t.common.appName}</p>
          <h1 className="max-w-[16ch] font-heading text-[clamp(2rem,4vw,3.2rem)] leading-[1.02] tracking-[-0.03em]">
            {t.notFound.title}
          </h1>
          <p className="max-w-md text-[15px] leading-relaxed text-muted-foreground">
            {t.notFound.text}
          </p>
          <div>
            <Button asChild>
              <Link href="/">{t.common.backToMap}</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
