"use client";

import { useEffect, useRef } from "react";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";

import { whenVisible } from "@/lib/dom/when-visible";
import { t } from "@/lib/i18n";

export type LatLng = { lat: number; lng: number };

export function LocationPicker({
  value,
  onChange,
}: {
  value: LatLng;
  onChange: (value: LatLng) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    let cancelled = false;
    let instance: MapLibreMap | null = null;

    const container = containerRef.current;

    const start = async () => {
      const maplibregl = await import("maplibre-gl");

      if (cancelled || !container) return;

      maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");

      instance = new maplibregl.Map({
        container,
        style: "https://tiles.openfreemap.org/styles/liberty",
        center: [valueRef.current.lng, valueRef.current.lat],
        zoom: 13,
        minZoom: 10,
        maxZoom: 17,
        attributionControl: { compact: true },
      });

      const map = instance;

      map.on("load", () => {
        if (cancelled) return;

        mapRef.current = map;

        const marker = new maplibregl.Marker({
          draggable: true,
          color: "#171717",
        })
          .setLngLat([valueRef.current.lng, valueRef.current.lat])
          .addTo(map);

        markerRef.current = marker;

        marker.on("dragend", () => {
          const position = marker.getLngLat();
          onChangeRef.current({ lat: position.lat, lng: position.lng });
        });

        map.on("click", (event) => {
          marker.setLngLat(event.lngLat);
          onChangeRef.current({
            lat: event.lngLat.lat,
            lng: event.lngLat.lng,
          });
        });
      });
    };

    const stopWaiting = container
      ? whenVisible(container, () => void start())
      : null;

    return () => {
      cancelled = true;
      stopWaiting?.();
      markerRef.current = null;
      mapRef.current = null;
      instance?.remove();
    };
  }, []);

  useEffect(() => {
    const marker = markerRef.current;

    if (!marker) return;

    const current = marker.getLngLat();

    if (
      Math.abs(current.lat - value.lat) < 0.000001 &&
      Math.abs(current.lng - value.lng) < 0.000001
    ) {
      return;
    }

    marker.setLngLat([value.lng, value.lat]);
  }, [value]);

  return (
    <div
      ref={containerRef}
      aria-label={t.ownPlace.location}
      className="h-64 w-full rounded-lg border border-border/60 bg-muted"
    />
  );
}
