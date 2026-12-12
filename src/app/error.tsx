"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <section className="mx-auto grid w-full max-w-3xl gap-4 px-4 py-16">
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
        {t.common.appName}
      </p>
      <h1 className="font-heading text-3xl font-semibold tracking-tight">
        {t.errorPage.title}
      </h1>
      <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
        {t.errorPage.text}
      </p>
      {error.digest ? (
        <p className="font-mono text-xs text-muted-foreground">
          {error.digest}
        </p>
      ) : null}
      <div>
        <Button type="button" onClick={reset}>
          {t.common.retry}
        </Button>
      </div>
    </section>
  );
}
