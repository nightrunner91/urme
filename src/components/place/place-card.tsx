import Image from "next/image";
import Link from "next/link";
import { MapPin } from "lucide-react";

import { Seal } from "@/components/brand/seal";
import { PhotoPlate } from "@/components/place/photo-plate";
import type { PlaceSummary } from "@/lib/places/types";
import { t } from "@/lib/i18n";

type PlaceCardProps = {
  place: PlaceSummary;
  note?: string | null;
  onShowOnMap?: () => void;
  href?: string | null;
};

export function PlaceCard({
  place,
  note,
  onShowOnMap,
  href = `/places/${place.id}`,
}: PlaceCardProps) {
  const name = place.nameRu ?? place.name;
  const coordinates = `${place.lat.toFixed(4)}, ${place.lng.toFixed(4)}`;

  const body = (
    <>
      <div className="relative aspect-[4/5] overflow-hidden bg-muted">
        {place.coverKey ? (
          <Image
            src={`/media/${place.coverKey}`}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 30vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <PhotoPlate
            category={place.category}
            coordinates={coordinates}
            label={t.categoryOne[place.category]}
          />
        )}

        {place.status !== "none" ? (
          <Seal
            category={place.category}
            state={place.status}
            size={48}
            className="pointer-events-none absolute right-3 top-3"
          />
        ) : null}
      </div>

      <div className="pt-4">
        {note ? <p className="label-mono mb-1.5">{note}</p> : null}
        <h3 className="font-heading text-[1.2rem] leading-[1.18] tracking-[-0.01em] decoration-1 underline-offset-4 group-hover:underline">
          {name}
        </h3>
        {place.status !== "none" ? (
          <span className="sr-only"> — {t.status[place.status]}</span>
        ) : null}
        <p className="mt-2 pr-12 font-mono text-[11px] uppercase leading-relaxed tracking-[0.08em] text-muted-foreground">
          {[t.categoryOne[place.category], place.address]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
    </>
  );

  return (
    <li className="group relative">
      {href ? (
        <Link href={href} className="block">
          {body}
        </Link>
      ) : (
        <div>{body}</div>
      )}

      {onShowOnMap ? (
        <button
          type="button"
          onClick={onShowOnMap}
          aria-label={`${t.map.showOnMap}: ${name}`}
          title={t.map.showOnMap}
          className="absolute bottom-0 right-0 grid size-11 place-items-center text-muted-foreground transition-colors hover:text-[var(--stamp)] focus-visible:text-[var(--stamp)]"
        >
          <MapPin aria-hidden className="size-4" />
        </button>
      ) : null}
    </li>
  );
}
