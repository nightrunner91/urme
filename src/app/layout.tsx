import type { Metadata } from "next";
import { Inter, Inter_Tight } from "next/font/google";
import Link from "next/link";
import "maplibre-gl/dist/maplibre-gl.css";

import { SiteHeader } from "@/components/site-header";
import { t } from "@/lib/i18n";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "cyrillic"],
});

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin", "cyrillic"],
});

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL ??
  process.env.BETTER_AUTH_URL ??
  "http://localhost:3002";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: t.meta.title,
    template: `%s · ${t.common.appName}`,
  },
  description: t.meta.description,
  applicationName: t.common.appName,
  openGraph: {
    type: "website",
    locale: "ru_RU",
    siteName: t.common.appName,
    title: t.meta.title,
    description: t.meta.description,
    url: "/",
  },
  twitter: {
    card: "summary",
    title: t.meta.title,
    description: t.meta.description,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ru"
      className={`${inter.variable} ${interTight.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:border focus:border-border focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:shadow-lg"
        >
          {t.common.skipToContent}
        </a>
        <SiteHeader />
        <main id="main" className="flex flex-1 flex-col">
          {children}
        </main>
        <footer className="border-t border-border/60">
          <div className="mx-auto flex w-full max-w-5xl flex-col gap-1 px-4 py-6 text-xs text-muted-foreground">
            <span>{t.meta.title}</span>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                © {new Date().getFullYear()} {t.common.appName}
              </span>
              <Link href="/attribution" className="hover:text-foreground">
                {t.footer.attribution}
              </Link>
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
