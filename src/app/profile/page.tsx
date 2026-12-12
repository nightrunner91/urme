import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Plus } from "lucide-react";

import { OwnPlaceForm } from "@/components/profile/own-place-form";
import { ProfileExplorer } from "@/components/profile/profile-explorer";
import { ProfileSettings } from "@/components/profile/profile-settings";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/lib/actions/auth";
import { t } from "@/lib/i18n";
import {
  getUserStats,
  listProfilePlaces,
} from "@/lib/places/profile-query";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: t.profile.title,
};

const MONTHS_GENITIVE = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
];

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

  const created = user.createdAt ? new Date(user.createdAt) : null;
  const memberSince = created
    ? `${MONTHS_GENITIVE[created.getMonth()]} ${created.getFullYear()}`
    : null;

  return (
    <section className="mx-auto w-full max-w-[1320px] px-5 py-10 lg:px-8 lg:py-14">
      <header className="grid gap-8">
        <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-6">
          <div>
            <p className="label-mono">
              {t.profile.title}
              {user.handle ? ` · @${user.handle}` : ""}
              {memberSince
                ? ` · ${t.profile.memberSince.replace("{date}", memberSince)}`
                : ""}
            </p>
            <h1 className="mt-3 font-heading text-[clamp(2.2rem,4.6vw,4rem)] leading-[1] tracking-[-0.03em]">
              {user.name}
            </h1>
            <p className="mt-4 max-w-xl text-sm text-muted-foreground">
              {user.isPublic ? t.profile.publicNote : t.profile.privateNote}
            </p>
          </div>

          {user.isPublic && user.handle ? (
            <Button asChild variant="outline">
              <Link href={`/u/${user.handle}`}>
                <ExternalLink aria-hidden />
                {t.profile.openPublicPage}
              </Link>
            </Button>
          ) : null}
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-7 border-y border-border/70 py-6 sm:grid-cols-3 lg:grid-cols-5">
          {statCards.map((card) => (
            <div key={card.label}>
              <dt className="label-mono">{card.label}</dt>
              <dd className="mt-1.5 font-heading text-[2.1rem] leading-none tabular-nums">
                {card.value}
              </dd>
            </div>
          ))}
        </dl>
      </header>

      <section className="mt-10 grid gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border/70 pb-3">
          <div>
            <h2 className="font-heading text-xl">{t.profile.mapTitle}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t.profile.mapHint}
            </p>
          </div>
        </div>

        <ProfileExplorer places={places} />
      </section>

      <div className="mt-12 grid gap-10 border-t border-border/70 pt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16">
        <details className="group self-start">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-heading text-xl [&::-webkit-details-marker]:hidden">
            <Plus aria-hidden className="size-4" />
            {t.ownPlace.add}
          </summary>
          <div className="grid gap-4 pt-4">
            <p className="max-w-md text-sm text-muted-foreground">
              {t.ownPlace.addHint}
            </p>
            <OwnPlaceForm mode="create" />
          </div>
        </details>

        <div className="grid gap-8">
          <ProfileSettings
            handle={user.handle ?? null}
            isPublic={user.isPublic ?? false}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-5">
            <p className="label-mono">
              {t.profile.emailLabel}: {user.email}
            </p>

            <form action={logoutAction}>
              <Button type="submit" variant="outline" size="sm">
                {t.nav.logout}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
