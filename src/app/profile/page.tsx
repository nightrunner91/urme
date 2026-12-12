import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Plus } from "lucide-react";

import { OwnPlaceForm } from "@/components/profile/own-place-form";
import { ProfileExplorer } from "@/components/profile/profile-explorer";
import { ProfileSettings } from "@/components/profile/profile-settings";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { logoutAction } from "@/lib/actions/auth";
import { t } from "@/lib/i18n";
import {
  getUserStats,
  listProfilePlaces,
} from "@/lib/places/profile-query";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: t.nav.profile,
};

export default async function ProfilePage() {
  const user = await requireUser();
  const [stats, places] = await Promise.all([
    getUserStats(user.id),
    listProfilePlaces(user.id),
  ]);

  const statCards: { label: string; value: number }[] = [
    { label: t.profile.stats.places, value: stats.placesVisited },
    { label: t.profile.stats.visits, value: stats.visits },
    { label: t.profile.stats.wants, value: stats.wants },
    { label: t.profile.stats.photos, value: stats.photos },
    { label: t.profile.stats.ownPlaces, value: stats.ownPlaces },
  ];

  return (
    <section className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-10">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            {t.profile.greeting.replace("{name}", user.name)}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {user.isPublic ? t.profile.publicNote : t.profile.privateNote}
          </p>
        </div>

        {user.isPublic && user.handle ? (
          <Button asChild variant="outline" size="sm">
            <Link href={`/u/${user.handle}`}>
              <ExternalLink aria-hidden />
              {t.profile.openPublicPage}
            </Link>
          </Button>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {statCards.map((card) => (
          <Card key={card.label} size="sm">
            <CardContent className="grid gap-1">
              <span className="text-xs text-muted-foreground">
                {card.label}
              </span>
              <span className="font-heading text-2xl font-semibold tabular-nums">
                {card.value}
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      <ProfileSettings
        handle={user.handle ?? null}
        isPublic={user.isPublic ?? false}
      />

      <details className="rounded-xl border border-border/60 bg-card">
        <summary className="flex cursor-pointer list-none items-center gap-2 p-4 text-sm font-medium [&::-webkit-details-marker]:hidden">
          <Plus aria-hidden className="size-4" />
          {t.ownPlace.add}
        </summary>
        <div className="grid gap-2 border-t border-border/60 p-4">
          <p className="text-xs text-muted-foreground">{t.ownPlace.addHint}</p>
          <OwnPlaceForm mode="create" />
        </div>
      </details>

      <section className="grid gap-3">
        <div>
          <h2 className="font-heading text-lg font-semibold tracking-tight">
            {t.profile.mapTitle}
          </h2>
          <p className="text-sm text-muted-foreground">{t.profile.mapHint}</p>
        </div>

        <ProfileExplorer places={places} />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
        <p className="text-xs text-muted-foreground">
          {t.profile.emailLabel}: {user.email}
        </p>

        <form action={logoutAction}>
          <Button type="submit" variant="outline" size="sm">
            {t.nav.logout}
          </Button>
        </form>
      </div>
    </section>
  );
}
