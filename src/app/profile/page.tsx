import type { Metadata } from "next";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { logoutAction } from "@/lib/actions/auth";
import { requireUser } from "@/lib/session";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: t.nav.profile,
};

export default async function ProfilePage() {
  const user = await requireUser();

  return (
    <section className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-10">
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          {t.profile.greeting.replace("{name}", user.name)}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {user.isPublic ? t.profile.publicNote : t.profile.privateNote}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t.profile.title}</CardTitle>
          <CardDescription>
            {t.profile.handleLabel}: {user.handle ?? t.profile.handleMissing}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 text-sm">
          <p>
            <span className="text-muted-foreground">{t.profile.emailLabel}:</span>{" "}
            {user.email}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.profile.statsTitle}</CardTitle>
          <CardDescription>{t.profile.statsHint}</CardDescription>
        </CardHeader>
      </Card>

      <form action={logoutAction}>
        <Button type="submit" variant="outline">
          {t.nav.logout}
        </Button>
      </form>
    </section>
  );
}
