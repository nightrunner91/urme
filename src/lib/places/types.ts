import type { PlaceCategory } from "@/lib/places/categories";
import type { PlaceStatus } from "@/lib/places/status";

export type PlaceSummary = {
  id: string;
  slug: string | null;
  name: string;
  nameRu: string | null;
  category: PlaceCategory;
  lat: number;
  lng: number;
  address: string | null;
  status: PlaceStatus;
  isOwn?: boolean;
  coverKey?: string | null;
};
