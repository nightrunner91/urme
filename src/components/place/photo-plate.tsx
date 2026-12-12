import { CATEGORY_ICONS } from "@/lib/places/category-visuals";
import type { PlaceCategory } from "@/lib/places/categories";
import { cn } from "@/lib/utils";

export function PhotoPlate({
  category,
  coordinates,
  label,
  className,
}: {
  category: PlaceCategory;
  coordinates?: string;
  label?: string;
  className?: string;
}) {
  const Icon = CATEGORY_ICONS[category];

  return (
    <div
      className={cn(
        "relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#e6dfcf] p-4",
        className,
      )}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-3 border border-ink/10"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 grid place-items-center"
      >
        <span className="grid size-20 place-items-center rounded-full border border-ink/20">
          <Icon strokeWidth={1.2} className="size-7 text-ink/45" />
        </span>
      </span>

      {label ? <span className="label-mono relative">{label}</span> : <span />}
      {coordinates ? (
        <span className="relative font-mono text-[10px] tracking-[0.08em] text-ink/45">
          {coordinates}
        </span>
      ) : null}
    </div>
  );
}
