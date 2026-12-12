import {
  Building2,
  Church,
  Coffee,
  Columns3,
  Drama,
  Landmark,
  MapPin,
  Trees,
  type LucideIcon,
} from "lucide-react";

import type { PlaceCategory } from "@/lib/places/categories";

export const CATEGORY_ICONS: Record<PlaceCategory, LucideIcon> = {
  museum: Landmark,
  park: Trees,
  monument: Columns3,
  building: Building2,
  church: Church,
  theater: Drama,
  cafe: Coffee,
  other: MapPin,
};
