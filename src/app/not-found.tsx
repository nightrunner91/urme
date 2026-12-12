import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: t.notFound.title,
};

export default function NotFound() {
  return (
    <section className="mx-auto grid w-full max-w-3xl gap-4 px-4 py-16">
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
        404 · {t.common.appName}
      </p>
      <h1 className="font-heading text-3xl font-semibold tracking-tight">
        {t.notFound.title}
      </h1>
      <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
        {t.notFound.text}
      </p>
      <div>
        <Button asChild>
          <Link href="/">{t.common.backToMap}</Link>
        </Button>
      </div>
    </section>
  );
}
