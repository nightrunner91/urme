import type { Metadata, Viewport } from "next";
import { Golos_Text, IBM_Plex_Mono, Literata } from "next/font/google";
import Link from "next/link";
import "maplibre-gl/dist/maplibre-gl.css";

import { BrandMark } from "@/components/brand/mark";
import { SiteHeader } from "@/components/site-header";
import { t } from "@/lib/i18n";
import "./globals.css";

const golos = Golos_Text({
  variable: "--font-golos",
  subsets: ["cyrillic", "latin"],
  display: "swap",
});

const literata = Literata({
  variable: "--font-literata",
  subsets: ["cyrillic", "latin"],
  display: "swap",
});

const plex = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500"],
  display: "swap",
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

export const viewport: Viewport = {
  themeColor: "#f2ede3",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ru"
      className={`${golos.variable} ${literata.variable} ${plex.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:border focus:border-ink focus:bg-surface focus:px-4 focus:py-2 focus:text-sm"
        >
          {t.common.skipToContent}
        </a>
        <SiteHeader />
        <main id="main" className="flex flex-1 flex-col">
          {children}
        </main>
        <footer className="border-t border-border/70">
          <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-5 py-8 sm:flex-row sm:items-end sm:justify-between lg:px-8">
            <div className="flex items-center gap-3">
              <BrandMark size={26} />
              <div>
                <p className="font-heading text-base leading-none">
                  {t.common.appName}
                </p>
                <p className="label-mono mt-1">{t.common.cityTag}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
              <span>
                © {new Date().getFullYear()} {t.common.appName}
              </span>
              <Link href="/attribution" className="hairline-link">
                {t.footer.attribution}
              </Link>
              <span className="label-mono">Карта © OpenStreetMap</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
