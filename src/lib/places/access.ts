export type PlaceVisibility = {
  ownerId: string | null;
};

export type VisitOwnership = {
  userId: string;
};

/**
 * Catalog places (ownerId null) are public. A user's own place is visible only
 * to its author, including when checking a mark or an uploaded photo.
 */
export function canViewPlace(
  userId: string | null,
  place: PlaceVisibility,
): boolean {
  if (place.ownerId === null) {
    return true;
  }

  return userId !== null && place.ownerId === userId;
}

export function ownsVisit(userId: string, visit: VisitOwnership): boolean {
  return visit.userId === userId;
}

/**
 * Only the author may edit or delete a personal place. Catalog places
 * (ownerId null) are curated by the owner of the project, not by users.
 */
export function ownsPlace(userId: string, place: PlaceVisibility): boolean {
  return place.ownerId !== null && place.ownerId === userId;
}
