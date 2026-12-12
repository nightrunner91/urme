"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

import { t } from "@/lib/i18n";

// The root layout is replaced when this boundary renders, so global CSS cannot
// be assumed. Keep the markup and styles self-contained.
export default function GlobalError({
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
    <html lang="ru">
      <body
        style={{
          alignItems: "center",
          background: "#f2ede3",
          color: "#191611",
          display: "flex",
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
          justifyContent: "center",
          margin: 0,
          minHeight: "100vh",
          padding: "2rem",
        }}
      >
        <main style={{ display: "grid", gap: "1rem", maxWidth: "28rem" }}>
          <p
            style={{
              color: "#635b50",
              fontSize: "0.7rem",
              letterSpacing: "0.14em",
              margin: 0,
              textTransform: "uppercase",
            }}
          >
            {t.common.appName} · {t.common.city}
          </p>
          <h1
            style={{
              fontSize: "2rem",
              fontWeight: 500,
              lineHeight: 1.1,
              margin: 0,
            }}
          >
            {t.errorPage.title}
          </h1>
          <p style={{ color: "#635b50", fontSize: "0.9rem", lineHeight: 1.6, margin: 0 }}>
            {t.errorPage.text}
          </p>
          <div>
            <button
              type="button"
              onClick={reset}
              style={{
                background: "#191611",
                border: 0,
                borderRadius: 2,
                color: "#f7f2e7",
                cursor: "pointer",
                fontSize: "0.9rem",
                minHeight: 44,
                padding: "0.6rem 1.1rem",
              }}
            >
              {t.common.retry}
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
