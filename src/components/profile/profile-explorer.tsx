"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";

import { PlaceCard } from "@/components/place/place-card";
import { PlaceMap, type PlaceMapHandle } from "@/components/map/place-map";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CATEGORY_ICONS } from "@/lib/places/category-visuals";
import { t } from "@/lib/i18n";
import { formatDate } from "@/lib/format/date";
import {
  PLACE_CATEGORIES,
  type PlaceCategory,
} from "@/lib/places/categories";
import type { ProfilePlace } from "@/lib/places/profile-query";
import type { PlaceStatus } from "@/lib/places/status";
import { cn } from "@/lib/utils";

type CategoryFilter = PlaceCategory | "all";
type StatusFilter = PlaceStatus | "all";

export function ProfileExplorer({ places }: { places: ProfilePlace[] }) {
  const mapRef = useRef<PlaceMapHandle | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return places.filter((place) => {
      if (category !== "all" && place.category !== category) return false;
      if (status !== "all" && place.status !== status) return false;
      if (!needle) return true;

      return [place.name, place.nameRu, place.address]
        .filter((value): value is string => Boolean(value))
        .some((value) => value.toLowerCase().includes(needle));
    });
  }, [places, query, category, status]);

  const resetFilters = () => {
    setQuery("");
    setCategory("all");
    setStatus("all");
  };

  const filtersActive = query !== "" || category !== "all" || status !== "all";
  const statusOptions = ["all", "visited", "want"] as const;

  if (places.length === 0) {
    return (
      <div className="grid justify-items-start gap-4 border border-border/70 bg-card p-8">
        <p className="max-w-md text-sm text-muted-foreground">
          {t.profile.placesEmpty}
        </p>
        <Button asChild size="sm">
          <Link href="/">{t.common.backToMap}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-5">
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t.map.searchPlaceholder}
          aria-label={t.map.searchLabel}
          className="h-12 pl-10 pr-11"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label={t.map.reset}
            className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center text-muted-foreground transition-colors hover:text-foreground"
          >
            <X aria-hidden className="size-4" />
          </button>
        ) : null}
      </div>

      <div className="-mx-5 overflow-x-auto px-5 [scrollbar-width:none] lg:mx-0 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
        <div className="flex w-max items-center gap-1.5 lg:w-auto lg:flex-wrap">
          <Chip active={category === "all"} onClick={() => setCategory("all")}>
            {t.map.all}
          </Chip>
          {PLACE_CATEGORIES.map((value) => {
            const Icon = CATEGORY_ICONS[value];

            return (
              <Chip
                key={value}
                active={category === value}
                onClick={() => setCategory(value)}
              >
                <Icon aria-hidden className="size-3.5" strokeWidth={1.6} />
                {t.categories[value]}
              </Chip>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border/70 pb-3">
        <div className="flex items-center gap-1">
          <span className="label-mono mr-2">{t.map.statusLabel}</span>
          {statusOptions.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setStatus(value)}
              aria-pressed={status === value}
              className={cn(
                "inline-flex min-h-9 items-center px-2 text-sm transition-colors",
                status === value
                  ? "text-[var(--stamp)] underline decoration-1 underline-offset-4"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {value === "all" ? t.map.all : t.status[value]}
            </button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-3">
          <span className="label-mono tabular-nums">
            {t.map.found.replace("{count}", String(filtered.length))}
          </span>
          {filtersActive ? (
            <Button
              type="button"
              size="sm"
              variant="link"
              onClick={resetFilters}
              className="h-9 px-0 text-xs"
            >
              {t.map.reset}
            </Button>
          ) : null}
        </div>
      </div>

      <PlaceMap
        ref={mapRef}
        id="profile-map"
        places={filtered}
        ariaLabel={t.profile.mapLabel}
        linkOwnPlaces
        fitToPlaces
        className="h-[42svh] min-h-[300px] border border-border/70"
      />

      {places.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t.profile.placesEmpty}
        </p>
      ) : null}

      {places.length > 0 && filtered.length === 0 ? (
        <div className="grid justify-items-start gap-3 border border-border/70 bg-card p-6">
          <p className="text-sm text-muted-foreground">{t.map.empty}</p>
          {filtersActive ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetFilters}
            >
              {t.map.reset}
            </Button>
          ) : null}
        </div>
      ) : null}

      {filtered.length > 0 ? (
        <ul className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((place) => {
            const note = place.isOwn
              ? t.profile.ownBadge
              : place.lastVisitedOn
                ? `${t.profile.visitsCount.replace("{count}", String(place.visitCount))} · ${formatDate(place.lastVisitedOn)}`
                : null;

            return (
              <PlaceCard
                key={place.id}
                place={place}
                note={note}
                onShowOnMap={() => mapRef.current?.focus(place)}
              />
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-11 shrink-0 items-center gap-1.5 border px-3 text-sm transition-colors lg:h-9",
        active
          ? "border-ink bg-ink text-primary-foreground"
          : "border-border/80 bg-transparent text-muted-foreground hover:border-ink/40 hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}
