"use client";

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from "react";
import type { GeoJSONSource, Map as MapLibreMap, Popup } from "maplibre-gl";

import { t } from "@/lib/i18n";
import { whenVisible } from "@/lib/dom/when-visible";
import type { PlaceSummary } from "@/lib/places/types";
import { cn } from "@/lib/utils";

export type PlaceMapHandle = {
  focus: (place: PlaceSummary) => void;
};

type PlaceMapProps = {
  places: PlaceSummary[];
  ariaLabel: string;
  className?: string;
  id?: string;
  linkOwnPlaces?: boolean;
  ref?: Ref<PlaceMapHandle>;
};

const CHISINAU_CENTER: [number, number] = [28.8372, 47.0245];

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

export function PlaceMap({
  places,
  ariaLabel,
  className,
  id,
  linkOwnPlaces = false,
  ref,
}: PlaceMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const maplibreRef = useRef<typeof import("maplibre-gl") | null>(null);
  const popupRef = useRef<Popup | null>(null);
  const placesRef = useRef(places);
  const linkOwnPlacesRef = useRef(linkOwnPlaces);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    placesRef.current = places;
  }, [places]);

  useEffect(() => {
    linkOwnPlacesRef.current = linkOwnPlaces;
  }, [linkOwnPlaces]);

  const focus = useCallback((place: PlaceSummary) => {
    const map = mapRef.current;
    const maplibregl = maplibreRef.current;

    if (!map || !maplibregl) return;

    map.flyTo({
      center: [place.lng, place.lat],
      zoom: Math.max(map.getZoom(), 14.5),
      duration: 700,
    });

    popupRef.current?.remove();

    const node = document.createElement("div");
    node.className = "grid gap-1";

    const linkToPlace = !place.isOwn || linkOwnPlacesRef.current;
    const title = document.createElement(linkToPlace ? "a" : "span");
    title.className = "font-heading text-sm font-semibold leading-tight";
    title.textContent = place.nameRu ?? place.name;

    if (linkToPlace) {
      (title as HTMLAnchorElement).href = `/places/${place.id}`;
    }

    node.append(title);

    const meta = document.createElement("span");
    meta.className = "text-xs text-muted-foreground";
    meta.textContent = [t.categoryOne[place.category], place.address]
      .filter(Boolean)
      .join(" · ");
    node.append(meta);

    popupRef.current = new maplibregl.Popup({
      offset: 14,
      closeButton: true,
    })
      .setLngLat([place.lng, place.lat])
      .setDOMContent(node)
      .addTo(map);
  }, []);

  useImperativeHandle(ref, () => ({ focus }), [focus]);

  useEffect(() => {
    let cancelled = false;
    let instance: MapLibreMap | null = null;

    const container = containerRef.current;

    const start = async () => {
      const maplibregl = await import("maplibre-gl");

      if (cancelled || !container) return;

      maplibreRef.current = maplibregl;
      maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");

      instance = new maplibregl.Map({
        container,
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
          const coordinates = (feature?.geometry as {
            coordinates?: [number, number];
          })?.coordinates;

          if (!source || typeof clusterId !== "number" || !coordinates) return;

          void source.getClusterExpansionZoom(clusterId).then((zoom) => {
            map.easeTo({ center: coordinates, zoom });
          });
        });

        map.on("click", "places", (event) => {
          const id = event.features?.[0]?.properties?.id;
          const place = placesRef.current.find((item) => item.id === id);

          if (place) focus(place);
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

        setReady(true);
      });
    };

    const stopWaiting = container
      ? whenVisible(container, () => void start())
      : null;

    return () => {
      cancelled = true;
      stopWaiting?.();
      popupRef.current?.remove();
      popupRef.current = null;
      const target = mapRef.current ?? instance;
      mapRef.current = null;
      maplibreRef.current = null;
      target?.remove();
    };
  }, [focus]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;

    const source = map.getSource("places") as GeoJSONSource | undefined;
    source?.setData(sourceData(places));
  }, [places, ready]);

  return (
    <div
      id={id}
      className="relative overflow-hidden rounded-xl border border-border/60"
    >
      <div
        ref={containerRef}
        role="region"
        className={cn("w-full bg-muted", className)}
        aria-label={ariaLabel}
      />
      {!ready ? (
        <div className="pointer-events-none absolute inset-0 grid place-items-center bg-background/85 text-sm text-foreground">
          {t.map.loading}
        </div>
      ) : null}
    </div>
  );
}
