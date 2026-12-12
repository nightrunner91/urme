"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { GeoJSONSource, Map as MapLibreMap, Popup } from "maplibre-gl";
import { ArrowUpRight, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

const CHISINAU_CENTER: [number, number] = [28.8372, 47.0245];

function readInitialFilter<T extends string>(name: string, values: readonly T[]) {
  if (typeof window === "undefined") return "all" as T | "all";

  const value = new URLSearchParams(window.location.search).get(name);
  return value && (values as readonly string[]).includes(value)
    ? (value as T)
    : ("all" as const);
}

function sourceData(places: PlaceSummary[]) {
  return {
    type: "FeatureCollection" as const,
    features: places.map((place) => ({
      type: "Feature" as const,
      geometry: {
        type: "Point" as const,
        coordinates: [place.lng, place.lat],
      },
      properties: {
        id: place.id,
        name: place.name,
        nameRu: place.nameRu,
        category: place.category,
        status: place.status,
        address: place.address,
      },
    })),
  };
}

export function CatalogExplorer({ isAuthenticated }: CatalogExplorerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const popupRef = useRef<Popup | null>(null);
  const placesRef = useRef<PlaceSummary[]>([]);
  const [mapReady, setMapReady] = useState(false);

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

  useEffect(() => {
    placesRef.current = places;
  }, [places]);

  const openPlace = useCallback((place: PlaceSummary) => {
    const map = mapRef.current;
    if (!map) return;

    map.flyTo({
      center: [place.lng, place.lat],
      zoom: Math.max(map.getZoom(), 14.5),
      duration: 700,
    });

    popupRef.current?.remove();

    const node = document.createElement("div");
    node.className = "grid gap-1";

    const title = document.createElement("a");
    title.href = `/places/${place.id}`;
    title.className = "font-heading text-sm font-semibold leading-tight";
    title.textContent = place.nameRu ?? place.name;
    node.append(title);

    const meta = document.createElement("span");
    meta.className = "text-xs text-muted-foreground";
    meta.textContent = [
      t.categoryOne[place.category],
      place.address,
    ]
      .filter(Boolean)
      .join(" · ");
    node.append(meta);

    void import("maplibre-gl").then(({ Popup }) => {
      if (!mapRef.current) return;
      popupRef.current = new Popup({ offset: 14, closeButton: true })
        .setLngLat([place.lng, place.lat])
        .setDOMContent(node)
        .addTo(mapRef.current);
    });
  }, []);

  // Create the map once; the component is client-only so the DOM exists.
  useEffect(() => {
    let cancelled = false;
    let instance: MapLibreMap | null = null;

    void (async () => {
      const maplibregl = await import("maplibre-gl");

      if (cancelled || !containerRef.current) return;

      maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");

      instance = new maplibregl.Map({
        container: containerRef.current,
        style: "https://tiles.openfreemap.org/styles/liberty",
        center: CHISINAU_CENTER,
        zoom: 12.1,
        minZoom: 9,
        maxZoom: 17,
        scrollZoom: false,
        attributionControl: { compact: true },
      });

      const map = instance;

      map.addControl(
        new maplibregl.NavigationControl({ showCompass: false }),
        "top-right",
      );

      map.on("load", () => {
        mapRef.current = map;

        map.addSource("places", {
          type: "geojson",
          data: sourceData(placesRef.current),
          cluster: true,
          clusterMaxZoom: 14,
          clusterRadius: 48,
        });

        map.addLayer({
          id: "clusters",
          type: "circle",
          source: "places",
          filter: ["has", "point_count"],
          paint: {
            "circle-color": "#171717",
            "circle-radius": ["step", ["get", "point_count"], 18, 10, 24, 30, 30],
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 2,
          },
        });

        map.addLayer({
          id: "cluster-count",
          type: "symbol",
          source: "places",
          filter: ["has", "point_count"],
          layout: {
            "text-field": ["to-string", ["get", "point_count"]],
            "text-font": ["Noto Sans Regular"],
            "text-size": 12,
          },
          paint: {
            "text-color": "#ffffff",
          },
        });

        map.addLayer({
          id: "places",
          type: "circle",
          source: "places",
          filter: ["!", ["has", "point_count"]],
          paint: {
            "circle-color": [
              "match",
              ["get", "status"],
              "visited",
              "#171717",
              "want",
              "#ffffff",
              "#a3a3a3",
            ],
            "circle-radius": 6,
            "circle-stroke-color": [
              "match",
              ["get", "status"],
              "visited",
              "#171717",
              "want",
              "#171717",
              "#ffffff",
            ],
            "circle-stroke-width": 2,
          },
        });

        map.on("click", "clusters", (event) => {
          const feature = event.features?.[0];
          const clusterId = feature?.properties?.cluster_id;
          const source = map.getSource("places") as GeoJSONSource | undefined;
          const coordinates = (feature?.geometry as { coordinates?: [number, number] })
            ?.coordinates;

          if (!source || typeof clusterId !== "number" || !coordinates) return;

          void source.getClusterExpansionZoom(clusterId).then((zoom) => {
            map.easeTo({ center: coordinates, zoom });
          });
        });

        map.on("click", "places", (event) => {
          const id = event.features?.[0]?.properties?.id;
          const place = placesRef.current.find((item) => item.id === id);

          if (place) openPlace(place);
        });

        map.on("mouseenter", "clusters", () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", "clusters", () => {
          map.getCanvas().style.cursor = "";
        });
        map.on("mouseenter", "places", () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", "places", () => {
          map.getCanvas().style.cursor = "";
        });

        setMapReady(true);
      });
    })();

    return () => {
      cancelled = true;
      popupRef.current?.remove();
      popupRef.current = null;
      const target = mapRef.current ?? instance;
      mapRef.current = null;
      target?.remove();
    };
  }, [openPlace]);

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
  }, [query, category, status, isAuthenticated]);

  // Refresh the map source when the result set changes.
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;

    const source = map.getSource("places") as GeoJSONSource | undefined;
    source?.setData(sourceData(places));
  }, [places, mapReady]);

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
          {isAuthenticated ? (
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
          ) : null}

          <span className="ml-auto tabular-nums">
            {t.map.found.replace("{count}", String(places.length))}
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

      <div className="relative overflow-hidden rounded-xl border border-border/60">
        <div
          ref={containerRef}
          className="h-[54vh] min-h-[360px] w-full bg-muted"
          aria-label={t.home.catalogTitle}
        />
        {!mapReady ? (
          <div className="pointer-events-none absolute inset-0 grid place-items-center bg-muted/70 text-sm text-muted-foreground">
            {t.map.loading}
          </div>
        ) : null}
      </div>

      <div className="grid gap-2">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            {t.map.resultsLabel}
          </h2>
          {error ? (
            <span className="text-xs text-destructive">{t.map.error}</span>
          ) : null}
        </div>

        {error && places.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/70 p-6 text-center text-sm text-muted-foreground">
            {t.map.error}
          </div>
        ) : null}

        {!error && !loading && places.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/70 p-6 text-center text-sm text-muted-foreground">
            {t.map.empty}
          </div>
        ) : null}

        <ul
          className={cn(
            "grid gap-px overflow-hidden rounded-xl border border-border/60 bg-border/60 sm:grid-cols-2 lg:grid-cols-3",
            loading && places.length === 0 && "opacity-60",
          )}
        >
          {places.map((place) => (
            <li key={place.id} className="bg-background">
              <div className="flex h-full flex-col gap-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      containerRef.current?.scrollIntoView({
                        behavior: "smooth",
                        block: "center",
                      });
                      openPlace(place);
                    }}
                    className="text-left font-heading text-sm font-semibold leading-snug hover:underline"
                  >
                    {place.nameRu ?? place.name}
                  </button>
                  {place.status !== "none" ? (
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
    </div>
  );
}
