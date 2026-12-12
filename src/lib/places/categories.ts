export const PLACE_CATEGORIES = [
  "museum",
  "park",
  "monument",
  "building",
  "church",
  "theater",
  "cafe",
  "other",
] as const;

export type PlaceCategory = (typeof PLACE_CATEGORIES)[number];

export const PLACE_STATUSES = ["visited", "want", "none"] as const;
