import Image from "next/image";
import { NotebookPen, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { t } from "@/lib/i18n";
import {
  deleteVisitAction,
  updateVisitAction,
} from "@/lib/actions/visits";
import type { VisitWithPhotos } from "@/lib/places/marks";
import { todayInChisinau } from "@/lib/validation/visits";

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function formatDate(isoDate: string): string {
  return dateFormatter.format(new Date(`${isoDate}T00:00:00Z`));
}

export function VisitJournal({ visits }: { visits: VisitWithPhotos[] }) {
  return (
    <section className="grid gap-3">
      <h2 className="font-heading text-lg font-semibold tracking-tight">
        {t.visits.title}
      </h2>

      {visits.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border/70 p-6 text-sm text-muted-foreground">
          {t.visits.empty}
        </p>
      ) : (
        <ol className="grid gap-3">
          {visits.map((visit) => (
            <li
              key={visit.id}
              className="grid gap-3 rounded-xl border border-border/60 bg-card p-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <time
                  dateTime={visit.visitedOn}
                  className="font-heading text-sm font-semibold"
                >
                  {formatDate(visit.visitedOn)}
                </time>

                <div className="flex items-center gap-1">
                  <details className="group">
                    <summary className="inline-flex h-7 cursor-pointer list-none items-center gap-1 rounded-md px-2 text-xs text-muted-foreground hover:bg-accent hover:text-foreground [&::-webkit-details-marker]:hidden">
                      <NotebookPen aria-hidden className="size-3.5" />
                      {t.visits.edit}
                    </summary>

                    <form
                      action={updateVisitAction.bind(null, visit.id)}
                      className="mt-2 grid gap-2 rounded-lg border border-border/60 p-3"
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
                          className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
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
                      className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 aria-hidden className="size-3.5" />
                      {t.visits.delete}
                    </Button>
                  </form>
                </div>
              </div>

              {visit.note ? (
                <p className="whitespace-pre-line text-sm leading-relaxed">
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
                        className="h-32 w-auto rounded-lg border border-border/60 object-cover"
                      />
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
