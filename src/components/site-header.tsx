import Link from "next/link";
import { LogOut } from "lucide-react";

import { BrandMark } from "@/components/brand/mark";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/lib/actions/auth";
import { t } from "@/lib/i18n";
import { getSession } from "@/lib/session";

export async function SiteHeader() {
  const session = await getSession();

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/92 backdrop-blur-sm">
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-4 px-5 lg:px-8">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-2.5 text-foreground"
          aria-label={t.common.appName}
        >
          <BrandMark size={28} />
          <span className="font-heading text-[1.35rem] leading-none tracking-tight">
            {t.common.appName}
          </span>
          <span className="label-mono hidden pb-0.5 sm:block">{t.common.city}</span>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-5">
          <Link
            href="/"
            className="hidden min-h-11 items-center text-sm text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
          >
            {t.nav.catalog}
          </Link>

          {session?.user ? (
            <>
              <Link
                href="/profile"
                className="inline-flex min-h-11 items-center text-sm font-medium transition-colors hover:text-[var(--stamp)]"
              >
                {t.nav.profile}
              </Link>
              <form action={logoutAction}>
                <Button
                  type="submit"
                  variant="ghost"
                  size="icon"
                  aria-label={t.nav.logout}
                  title={t.nav.logout}
                  className="text-muted-foreground"
                >
                  <LogOut aria-hidden />
                </Button>
              </form>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center px-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {t.nav.login}
              </Link>
              <Button asChild size="sm" className="h-11 px-4">
                <Link href="/register">{t.nav.register}</Link>
              </Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
