"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";

import { PlaceCard } from "@/components/place/place-card";
import { PlaceMap, type PlaceMapHandle } from "@/components/map/place-map";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CATEGORY_ICONS } from "@/lib/places/category-visuals";
import { t } from "@/lib/i18n";
import {
  PLACE_CATEGORIES,
  PLACE_STATUSES,
  type PlaceCategory,
} from "@/lib/places/categories";
import type { PlaceSummary } from "@/lib/places/types";
import type { PlaceStatus } from "@/lib/places/status";
import { cn } from "@/lib/utils";

type CategoryFilter = PlaceCategory | "all";
type StatusFilter = PlaceStatus | "all";

type CatalogExplorerProps = {
  isAuthenticated: boolean;
};

function readInitialFilter<T extends string>(name: string, values: readonly T[]) {
  if (typeof window === "undefined") return "all" as T | "all";

  const value = new URLSearchParams(window.location.search).get(name);
  return value && (values as readonly string[]).includes(value)
    ? (value as T)
    : ("all" as const);
}

export function CatalogExplorer({ isAuthenticated }: CatalogExplorerProps) {
  const mapRef = useRef<PlaceMapHandle | null>(null);

  const [query, setQuery] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("q") ?? "";
  });
  const [category, setCategory] = useState<CategoryFilter>(() =>
    readInitialFilter("category", PLACE_CATEGORIES),
  );
  const [status, setStatus] = useState<StatusFilter>(() =>
    readInitialFilter("status", PLACE_STATUSES),
  );

  const [places, setPlaces] = useState<PlaceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const openPlace = useCallback((place: PlaceSummary) => {
    document.getElementById("catalog-map")?.scrollIntoView({
      block: "center",
    });
    mapRef.current?.focus(place);
  }, []);

  // Push filter state into the URL so links are shareable.
  useEffect(() => {
    const params = new URLSearchParams();

    if (query) params.set("q", query);
    if (category !== "all") params.set("category", category);
    if (status !== "all" && isAuthenticated) params.set("status", status);

    const search = params.toString();
    window.history.replaceState(null, "", search ? `/?${search}` : "/");
  }, [query, category, status, isAuthenticated]);

  // Fetch places for the current filters.
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();

    if (query.trim()) params.set("q", query.trim());
    if (category !== "all") params.set("category", category);
    if (status !== "all" && isAuthenticated) params.set("status", status);

    const timer = window.setTimeout(
      async () => {
        setLoading(true);
        setError(false);

        try {
          const response = await fetch(`/api/places?${params.toString()}`, {
            signal: controller.signal,
          });

          if (!response.ok) throw new Error("request failed");

          const data = (await response.json()) as { places: PlaceSummary[] };

          if (!controller.signal.aborted) {
            setPlaces(data.places);
          }
        } catch {
          if (!controller.signal.aborted) setError(true);
        } finally {
          if (!controller.signal.aborted) setLoading(false);
        }
      },
      query ? 250 : 0,
    );

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, category, status, isAuthenticated, attempt]);

  const resetFilters = () => {
    setQuery("");
    setCategory("all");
    setStatus("all");
  };

  const filtersActive = query !== "" || category !== "all" || status !== "all";

  return (
    <div className="flex flex-col lg:grid lg:grid-cols-[minmax(0,1.06fr)_minmax(0,0.94fr)] lg:items-start">
      <div className="order-2 px-5 py-6 lg:order-1 lg:py-8 lg:pr-8 lg:pl-[max(2rem,calc((100vw-1440px)/2+2rem))] xl:pr-12">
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
              <CategoryChip
                active={category === "all"}
                onClick={() => setCategory("all")}
              >
                {t.map.all}
              </CategoryChip>
              {PLACE_CATEGORIES.map((value) => {
                const Icon = CATEGORY_ICONS[value];

                return (
                  <CategoryChip
                    key={value}
                    active={category === value}
                    onClick={() => setCategory(value)}
                  >
                    <Icon aria-hidden className="size-3.5" strokeWidth={1.6} />
                    {t.categories[value]}
                  </CategoryChip>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border/70 pb-3">
            {isAuthenticated ? (
              <div className="flex items-center gap-1">
                <span className="label-mono mr-2">{t.map.statusLabel}</span>
                {(["all", ...PLACE_STATUSES] as const).map((value) => (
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
            ) : (
              <span />
            )}

            <div className="ml-auto flex items-center gap-3">
              <span className="label-mono tabular-nums">
                {t.map.found.replace("{count}", String(places.length))}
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
        </div>

        <section className="mt-6" aria-label={t.map.resultsLabel}>
          <h2 className="sr-only">{t.map.resultsLabel}</h2>

          {error ? (
            <div className="grid justify-items-start gap-3 border border-border/70 bg-card p-5">
              <p className="text-sm text-destructive">{t.map.error}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAttempt((value) => value + 1)}
              >
                {t.map.retry}
              </Button>
            </div>
          ) : null}

          {!error && loading && places.length === 0 ? (
            <ul className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2">
              {[0, 1, 2, 3].map((index) => (
                <li key={index}>
                  <div className="aspect-[4/5] bg-muted" />
                  <div className="mt-4 h-5 w-2/3 bg-muted" />
                  <div className="mt-2 h-3 w-1/3 bg-muted" />
                </li>
              ))}
            </ul>
          ) : null}

          {!error && !loading && places.length === 0 ? (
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

          {!error && places.length > 0 ? (
            <ul
              className={cn(
                "grid grid-cols-1 gap-x-5 gap-y-8 transition-opacity sm:grid-cols-2",
                loading && "opacity-60",
              )}
            >
              {places.map((place) => (
                <PlaceCard
                  key={place.id}
                  place={place}
                  onShowOnMap={() => openPlace(place)}
                />
              ))}
            </ul>
          ) : null}
        </section>
      </div>

      <aside className="order-1 relative h-[42svh] min-h-[260px] border-b border-border/70 bg-muted lg:order-2 lg:sticky lg:top-16 lg:h-[calc(100svh-4rem)] lg:border-b-0 lg:border-l">
        <PlaceMap
          ref={mapRef}
          id="catalog-map"
          places={places}
          ariaLabel={t.home.catalogTitle}
          className="h-full w-full"
        />
      </aside>
    </div>
  );
}

function CategoryChip({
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
