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

export const metadata: Metadata = {
  title: {
    default: t.meta.title,
    template: `%s · ${t.common.appName}`,
  },
  description: t.meta.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ru"
      className={`${inter.variable} ${interTight.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <SiteHeader />
        <main className="flex flex-1 flex-col">{children}</main>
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
