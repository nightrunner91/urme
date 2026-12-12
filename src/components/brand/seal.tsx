import type { CSSProperties } from "react";

import { CATEGORY_ICONS } from "@/lib/places/category-visuals";
import type { PlaceCategory } from "@/lib/places/categories";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type SealState = "visited" | "want" | "none";

export function Seal({
  category,
  state,
  date,
  size = 56,
  className,
}: {
  category: PlaceCategory;
  state: SealState;
  date?: string;
  size?: number;
  className?: string;
}) {
  if (state === "none") return null;

  const Icon = CATEGORY_ICONS[category];
  const visited = state === "visited";
  const label = visited ? (date ?? t.status.visited) : t.status.want;
  const style = {
    width: size,
    height: size,
    fontSize: Math.max(6.5, size * 0.105),
    background: visited
      ? "color-mix(in oklab, var(--stamp) 7%, var(--paper))"
      : "var(--paper)",
  } satisfies CSSProperties;

  return (
    <span
      aria-hidden
      style={style}
      className={cn(
        "relative inline-flex shrink-0 -rotate-6 flex-col items-center justify-center rounded-full border text-center",
        visited
          ? "border-[var(--stamp)] text-[var(--stamp)]"
          : "border-ink/70 text-ink/75",
        className,
      )}
    >
      <span
        className={cn(
          "pointer-events-none absolute inset-[3px] rounded-full border",
          visited
            ? "border-[var(--stamp)]/45"
            : "border-dashed border-ink/35",
        )}
      />
      <Icon
        aria-hidden
        strokeWidth={1.5}
        style={{ width: size * 0.28, height: size * 0.28 }}
        className={cn(visited ? "text-[var(--stamp)]" : "text-ink/70")}
      />
      <span className="mt-[0.28em] font-mono uppercase leading-none tracking-[0.08em]">
        {label}
      </span>
    </span>
  );
}
