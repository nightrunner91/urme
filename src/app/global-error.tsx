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
          background: "#ffffff",
          color: "#171717",
          display: "flex",
          fontFamily:
            "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
          justifyContent: "center",
          margin: 0,
          minHeight: "100vh",
          padding: "2rem",
        }}
      >
        <main style={{ display: "grid", gap: "1rem", maxWidth: "28rem" }}>
          <p
            style={{
              color: "#737373",
              fontSize: "0.75rem",
              letterSpacing: "0.14em",
              margin: 0,
              textTransform: "uppercase",
            }}
          >
            {t.common.appName}
          </p>
          <h1 style={{ fontSize: "1.875rem", lineHeight: 1.15, margin: 0 }}>
            {t.errorPage.title}
          </h1>
          <p style={{ color: "#525252", fontSize: "0.875rem", lineHeight: 1.6, margin: 0 }}>
            {t.errorPage.text}
          </p>
          <div>
            <button
              type="button"
              onClick={reset}
              style={{
                background: "#171717",
                border: 0,
                borderRadius: "0.5rem",
                color: "#ffffff",
                cursor: "pointer",
                fontSize: "0.875rem",
                padding: "0.6rem 1rem",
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
