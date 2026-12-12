import Link from "next/link";
import { LogOut } from "lucide-react";

import { logoutAction } from "@/lib/actions/auth";
import { t } from "@/lib/i18n";
import { getSession } from "@/lib/session";
import { Button } from "@/components/ui/button";

export async function SiteHeader() {
  const session = await getSession();

  return (
    <header className="border-b border-border/60">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-4">
        <Link href="/" className="font-heading text-lg font-semibold tracking-tight">
          {t.common.appName}
        </Link>

        <nav className="flex items-center gap-1 text-sm">
          {session?.user ? (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/profile">{t.nav.profile}</Link>
              </Button>
              <form action={logoutAction}>
                <Button type="submit" variant="ghost" size="sm">
                  <LogOut aria-hidden />
                  {t.nav.logout}
                </Button>
              </form>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">{t.nav.login}</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/register">{t.nav.register}</Link>
              </Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
