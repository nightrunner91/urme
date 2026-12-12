"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { t } from "@/lib/i18n";
import { createVisitAction } from "@/lib/actions/visits";
import { uploadVisitPhoto } from "@/lib/photos/client";
import {
  MAX_PHOTOS_PER_VISIT,
  PHOTO_CONTENT_TYPES,
} from "@/lib/photos/rules";
import {
  todayInChisinau,
  visitCreateSchema,
} from "@/lib/validation/visits";

type Message = { kind: "error" | "success" | "warning"; text: string };

export function VisitComposer({
  placeId,
  storageEnabled,
}: {
  placeId: string;
  storageEnabled: boolean;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement | null>(null);
  const [visitedOn, setVisitedOn] = useState(() => todayInChisinau());
  const [note, setNote] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  const maxDate = todayInChisinau();

  function onFilesChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);

    if (selected.length > MAX_PHOTOS_PER_VISIT) {
      setMessage({
        kind: "error",
        text: t.visits.photosTooMany.replace(
          "{count}",
          String(MAX_PHOTOS_PER_VISIT),
        ),
      });
      setFiles(selected.slice(0, MAX_PHOTOS_PER_VISIT));
      return;
    }

    const unsupported = selected.find(
      (file) => !(PHOTO_CONTENT_TYPES as readonly string[]).includes(file.type),
    );

    if (unsupported) {
      setMessage({ kind: "error", text: t.visits.fileUnsupported });
      event.target.value = "";
      return;
    }

    setMessage(null);
    setFiles(selected);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    const parsed = visitCreateSchema.safeParse({
      placeId,
      visitedOn,
      note,
    });

    if (!parsed.success) {
      setMessage({ kind: "error", text: t.visits.errors.invalid });
      return;
    }

    setSaving(true);
    setMessage(null);

    try {
      const result = await createVisitAction(parsed.data);

      if (!result.ok) {
        setMessage({ kind: "error", text: result.error });
        return;
      }

      let failed = 0;

      for (const file of files) {
        try {
          await uploadVisitPhoto({
            file,
            placeId,
            visitId: result.visitId,
          });
        } catch {
          failed += 1;
        }
      }

      formRef.current?.reset();
      setVisitedOn(todayInChisinau());
      setNote("");
      setFiles([]);

      if (failed > 0) {
        setMessage({
          kind: "warning",
          text: t.visits.partialPhotos
            .replace("{failed}", String(failed))
            .replace("{total}", String(files.length)),
        });
      } else {
        setMessage({ kind: "success", text: t.visits.saved });
      }

      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      className="grid gap-3 rounded-xl border border-border/60 bg-card p-4"
    >
      <div className="grid gap-1">
        <h3 className="font-heading text-base font-semibold tracking-tight">
          {t.visits.formTitle}
        </h3>
        <p className="text-xs text-muted-foreground">{t.visits.formHint}</p>
      </div>

      <div className="grid gap-2 sm:max-w-xs">
        <Label htmlFor="visited-on">{t.visits.dateLabel}</Label>
        <Input
          id="visited-on"
          type="date"
          required
          max={maxDate}
          min="1900-01-01"
          value={visitedOn}
          onChange={(event) => setVisitedOn(event.target.value)}
          disabled={saving}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="visit-note">{t.visits.noteLabel}</Label>
        <textarea
          id="visit-note"
          rows={3}
          maxLength={2000}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder={t.visits.notePlaceholder}
          disabled={saving}
          className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
        />
      </div>

      {storageEnabled ? (
        <div className="grid gap-2">
          <Label htmlFor="visit-photos">{t.visits.photosLabel}</Label>
          <label
            htmlFor="visit-photos"
            className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border/70 px-3 py-2 text-sm text-muted-foreground hover:border-border hover:text-foreground"
          >
            <ImagePlus aria-hidden className="size-4" />
            {files.length > 0
              ? files.map((file) => file.name).join(", ")
              : t.visits.photosHint.replace(
                  "{count}",
                  String(MAX_PHOTOS_PER_VISIT),
                )}
          </label>
          <input
            id="visit-photos"
            type="file"
            accept={PHOTO_CONTENT_TYPES.join(",")}
            multiple
            onChange={onFilesChange}
            disabled={saving}
            className="sr-only"
          />
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          {t.visits.photosDisabled}
        </p>
      )}

      {message ? (
        <Alert variant={message.kind === "error" ? "destructive" : "default"}>
          <AlertDescription>{message.text}</AlertDescription>
        </Alert>
      ) : null}

      <div>
        <Button type="submit" disabled={saving}>
          {saving ? t.visits.saving : t.visits.submit}
        </Button>
      </div>
    </form>
  );
}
