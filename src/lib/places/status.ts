export type PlaceStatus = "visited" | "want" | "none";

export type PlaceMarks = {
  hasVisits: boolean;
  hasWant: boolean;
};

/**
 * A place with at least one visit is "visited", even if it is also wanted.
 * The status is never stored; it is derived from visits and wants.
 */
export function derivePlaceStatus(marks: PlaceMarks): PlaceStatus {
  if (marks.hasVisits) {
    return "visited";
  }

  if (marks.hasWant) {
    return "want";
  }

  return "none";
}
