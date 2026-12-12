import Image from "next/image";
import { NotebookPen, Trash2 } from "lucide-react";

import { Seal } from "@/components/brand/seal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { t } from "@/lib/i18n";
import {
  deleteVisitAction,
  updateVisitAction,
} from "@/lib/actions/visits";
import { formatDate } from "@/lib/format/date";
import type { PlaceCategory } from "@/lib/places/categories";
import type { VisitWithPhotos } from "@/lib/places/marks";
import { todayInChisinau } from "@/lib/validation/visits";

const textareaClass =
  "w-full rounded-[2px] border border-input bg-[#fbf7ee] px-3 py-2 text-[15px] outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-[var(--stamp)] focus-visible:ring-2 focus-visible:ring-ring/20";

export function VisitJournal({
  visits,
  category,
}: {
  visits: VisitWithPhotos[];
  category: PlaceCategory;
}) {
  return (
    <section className="grid gap-4">
      <div className="flex items-baseline justify-between gap-4 border-b border-border/70 pb-2">
        <h2 className="font-heading text-xl">{t.visits.title}</h2>
        <span className="label-mono tabular-nums">
          {visits.length > 0 ? visits.length : ""}
        </span>
      </div>

      {visits.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t.visits.empty}</p>
      ) : (
        <ol className="grid">
          {visits.map((visit) => (
            <li
              key={visit.id}
              className="grid gap-4 border-b border-border/60 py-6 first:pt-2 md:grid-cols-[7rem_minmax(0,1fr)] md:gap-8"
            >
              <div className="flex items-start gap-3 md:flex-col md:gap-2">
                <Seal
                  category={category}
                  state="visited"
                  size={44}
                />
                <time
                  dateTime={visit.visitedOn}
                  className="label-mono pt-1 md:pt-0"
                >
                  {formatDate(visit.visitedOn)}
                </time>
              </div>

              <div className="grid gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-1">
                    <details className="group">
                      <summary className="inline-flex h-9 cursor-pointer list-none items-center gap-1.5 px-1 text-xs text-muted-foreground transition-colors hover:text-foreground [&::-webkit-details-marker]:hidden">
                        <NotebookPen aria-hidden className="size-3.5" />
                        {t.visits.edit}
                      </summary>

                      <form
                        action={updateVisitAction.bind(null, visit.id)}
                        className="mt-3 grid gap-3 border border-border/70 bg-card p-4"
                      >
                        <div className="grid gap-1.5">
                          <Label htmlFor={`visit-date-${visit.id}`}>
                            {t.visits.dateLabel}
                          </Label>
                          <Input
                            id={`visit-date-${visit.id}`}
                            name="visitedOn"
                            type="date"
                            required
                            min="1900-01-01"
                            max={todayInChisinau()}
                            defaultValue={visit.visitedOn}
                          />
                        </div>
                        <div className="grid gap-1.5">
                          <Label htmlFor={`visit-note-${visit.id}`}>
                            {t.visits.noteLabel}
                          </Label>
                          <textarea
                            id={`visit-note-${visit.id}`}
                            name="note"
                            rows={3}
                            maxLength={2000}
                            defaultValue={visit.note ?? ""}
                            placeholder={t.visits.notePlaceholder}
                            className={textareaClass}
                          />
                        </div>
                        <div>
                          <Button type="submit" size="sm">
                            {t.visits.save}
                          </Button>
                        </div>
                      </form>
                    </details>

                    <form action={deleteVisitAction.bind(null, visit.id)}>
                      <Button
                        type="submit"
                        variant="ghost"
                        size="sm"
                        className="h-9 px-1.5 text-xs text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 aria-hidden className="size-3.5" />
                        {t.visits.delete}
                      </Button>
                    </form>
                  </div>
                </div>

                {visit.note ? (
                  <p className="prose-note whitespace-pre-line text-foreground/90">
                    {visit.note}
                  </p>
                ) : null}

                {visit.photos.length > 0 ? (
                  <ul className="flex flex-wrap gap-2">
                    {visit.photos.map((photo) => (
                      <li key={photo.id}>
                        <Image
                          src={`/media/${photo.storageKey}`}
                          alt={t.visits.photoAlt}
                          width={photo.width}
                          height={photo.height}
                          sizes="240px"
                          className="h-36 w-auto border border-border/60 object-cover"
                        />
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
