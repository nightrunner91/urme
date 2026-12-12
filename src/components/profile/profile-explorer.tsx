"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search, X } from "lucide-react";

import { PlaceMap, type PlaceMapHandle } from "@/components/map/place-map";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { t } from "@/lib/i18n";
import { formatDate } from "@/lib/format/date";
import {
  PLACE_CATEGORIES,
  PLACE_STATUSES,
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

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 rounded-xl border border-border/60 bg-card p-3 md:p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t.map.searchPlaceholder}
              aria-label={t.map.searchLabel}
              className="h-10 pl-9"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={t.map.reset}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground"
              >
                <X aria-hidden className="size-4" />
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {t.map.categoryLabel}
            {(["all", ...PLACE_CATEGORIES] as const).map((value) => (
              <Button
                key={value}
                type="button"
                size="sm"
                variant={category === value ? "default" : "outline"}
                onClick={() => setCategory(value)}
              >
                {value === "all" ? t.map.all : t.categories[value]}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-1.5">
            <span>{t.map.statusLabel}</span>
            {(["all", ...PLACE_STATUSES] as const).map((value) => (
              <Button
                key={value}
                type="button"
                size="sm"
                variant={status === value ? "secondary" : "ghost"}
                onClick={() => setStatus(value)}
                className="h-7 px-2 text-xs"
              >
                {value === "all" ? t.map.all : t.status[value]}
              </Button>
            ))}
          </div>

          <span className="ml-auto tabular-nums">
            {t.map.found.replace("{count}", String(filtered.length))}
          </span>

          {filtersActive ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={resetFilters}
              className="h-7 px-2 text-xs"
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
        className="h-[46vh] min-h-[320px]"
      />

      {places.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/70 p-6 text-center text-sm text-muted-foreground">
          {t.profile.placesEmpty}
        </div>
      ) : null}

      {places.length > 0 && filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/70 p-6 text-center text-sm text-muted-foreground">
          {t.map.empty}
        </div>
      ) : null}

      <ul
        className={cn(
          "grid gap-px overflow-hidden rounded-xl border border-border/60 bg-border/60 sm:grid-cols-2 lg:grid-cols-3",
        )}
      >
        {filtered.map((place) => (
          <li key={place.id} className="bg-background">
            <div className="flex h-full flex-col gap-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    document.getElementById("profile-map")?.scrollIntoView({
                      behavior: "smooth",
                      block: "center",
                    });
                    mapRef.current?.focus(place);
                  }}
                  className="text-left font-heading text-sm font-semibold leading-snug hover:underline"
                >
                  {place.nameRu ?? place.name}
                </button>
                {place.isOwn ? (
                  <span className="shrink-0 rounded-full border border-border/70 px-2 py-0.5 text-[11px] text-muted-foreground">
                    {t.profile.ownBadge}
                  </span>
                ) : place.status !== "none" ? (
                  <span className="shrink-0 rounded-full border border-border/70 px-2 py-0.5 text-[11px] text-muted-foreground">
                    {t.status[place.status]}
                  </span>
                ) : null}
              </div>

              <p className="text-xs text-muted-foreground">
                {[t.categoryOne[place.category], place.address]
                  .filter(Boolean)
                  .join(" · ")}
              </p>

              <p className="text-xs text-muted-foreground">
                {t.profile.visitsCount.replace(
                  "{count}",
                  String(place.visitCount),
                )}
                {place.lastVisitedOn
                  ? ` · ${t.profile.lastVisit.replace(
                      "{date}",
                      formatDate(place.lastVisitedOn),
                    )}`
                  : ""}
              </p>

              <div className="mt-auto flex items-center justify-end pt-1">
                <Link
                  href={`/places/${place.id}`}
                  className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
                >
                  {t.map.open}
                  <ArrowUpRight aria-hidden className="size-3.5" />
                </Link>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
