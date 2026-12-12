"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { LocationPicker, type LatLng } from "@/components/map/location-picker";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createOwnPlaceAction,
  updateOwnPlaceAction,
} from "@/lib/actions/places";
import { t } from "@/lib/i18n";
import {
  PLACE_CATEGORIES,
  type PlaceCategory,
} from "@/lib/places/categories";

export type OwnPlaceFormPlace = {
  id: string;
  name: string;
  category: PlaceCategory;
  address: string | null;
  description: string | null;
  openingHours: string | null;
  website: string | null;
  lat: number;
  lng: number;
};

export function OwnPlaceForm({
  mode,
  place,
}: {
  mode: "create" | "edit";
  place?: OwnPlaceFormPlace;
}) {
  const router = useRouter();
  const [name, setName] = useState(place?.name ?? "");
  const [category, setCategory] = useState<PlaceCategory>(
    place?.category ?? "other",
  );
  const [address, setAddress] = useState(place?.address ?? "");
  const [description, setDescription] = useState(place?.description ?? "");
  const [openingHours, setOpeningHours] = useState(place?.openingHours ?? "");
  const [website, setWebsite] = useState(place?.website ?? "");
  const [point, setPoint] = useState<LatLng>({
    lat: place?.lat ?? 47.0245,
    lng: place?.lng ?? 28.8372,
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{
    kind: "error" | "success";
    text: string;
  } | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    const fields = {
      name,
      category,
      address,
      description,
      openingHours,
      website,
      lat: point.lat,
      lng: point.lng,
    };

    setSaving(true);
    setMessage(null);

    try {
      const result =
        mode === "create"
          ? await createOwnPlaceAction(fields)
          : await updateOwnPlaceAction({
              ...fields,
              placeId: place?.id ?? "",
            });

      if (!result.ok) {
        setMessage({ kind: "error", text: result.error });
        return;
      }

      if (mode === "create") {
        router.push(`/places/${result.placeId}`);
        return;
      }

      setMessage({ kind: "success", text: t.ownPlace.saved });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  const idPrefix = mode === "create" ? "new" : place?.id ?? "edit";

  return (
    <form
      onSubmit={onSubmit}
      className="grid gap-3 rounded-xl border border-border/60 bg-card p-4"
    >
      <div className="grid gap-1">
        <h2 className="font-heading text-base font-semibold tracking-tight">
          {mode === "create" ? t.ownPlace.formTitle : t.ownPlace.editTitle}
        </h2>
        <p className="text-xs text-muted-foreground">{t.ownPlace.formHint}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor={`place-name-${idPrefix}`}>{t.ownPlace.name}</Label>
          <Input
            id={`place-name-${idPrefix}`}
            required
            minLength={2}
            maxLength={120}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t.ownPlace.namePlaceholder}
            disabled={saving}
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor={`place-category-${idPrefix}`}>
            {t.ownPlace.category}
          </Label>
          <select
            id={`place-category-${idPrefix}`}
            value={category}
            onChange={(event) =>
              setCategory(event.target.value as PlaceCategory)
            }
            disabled={saving}
            className="h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
          >
            {PLACE_CATEGORIES.map((value) => (
              <option key={value} value={value}>
                {t.categoryOne[value]}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-2 sm:col-span-2">
          <Label htmlFor={`place-address-${idPrefix}`}>
            {t.ownPlace.address}
          </Label>
          <Input
            id={`place-address-${idPrefix}`}
            maxLength={200}
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            placeholder={t.ownPlace.addressPlaceholder}
            disabled={saving}
          />
        </div>

        <div className="grid gap-2 sm:col-span-2">
          <Label htmlFor={`place-description-${idPrefix}`}>
            {t.ownPlace.description}
          </Label>
          <textarea
            id={`place-description-${idPrefix}`}
            rows={3}
            maxLength={900}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder={t.ownPlace.descriptionPlaceholder}
            disabled={saving}
            className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor={`place-hours-${idPrefix}`}>
            {t.ownPlace.openingHours}
          </Label>
          <Input
            id={`place-hours-${idPrefix}`}
            maxLength={200}
            value={openingHours}
            onChange={(event) => setOpeningHours(event.target.value)}
            placeholder={t.ownPlace.openingHoursPlaceholder}
            disabled={saving}
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor={`place-website-${idPrefix}`}>
            {t.ownPlace.website}
          </Label>
          <Input
            id={`place-website-${idPrefix}`}
            type="url"
            maxLength={300}
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
            placeholder={t.ownPlace.websitePlaceholder}
            disabled={saving}
          />
        </div>
      </div>

      <div className="grid gap-2">
        <Label>{t.ownPlace.location}</Label>
        <LocationPicker value={point} onChange={setPoint} />
        <p className="text-xs text-muted-foreground">
          {t.ownPlace.locationHint}{" "}
          {t.ownPlace.selectedLocation
            .replace("{lat}", point.lat.toFixed(5))
            .replace("{lng}", point.lng.toFixed(5))}
        </p>
      </div>

      {message ? (
        <Alert variant={message.kind === "error" ? "destructive" : "default"}>
          <AlertDescription>{message.text}</AlertDescription>
        </Alert>
      ) : null}

      <div>
        <Button type="submit" disabled={saving}>
          {saving
            ? t.ownPlace.saving
            : mode === "create"
              ? t.ownPlace.submit
              : t.ownPlace.save}
        </Button>
      </div>
    </form>
  );
}
