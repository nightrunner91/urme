"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ExternalLink, Globe2, Lock } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  toggleProfileVisibilityAction,
  updateHandleAction,
  type HandleFormState,
} from "@/lib/actions/places";
import { t } from "@/lib/i18n";

export function ProfileSettings({
  handle,
  isPublic,
}: {
  handle: string | null;
  isPublic: boolean;
}) {
  const [state, formAction, pending] = useActionState<HandleFormState, FormData>(
    updateHandleAction,
    {},
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {isPublic ? (
            <Globe2 aria-hidden className="size-4" />
          ) : (
            <Lock aria-hidden className="size-4" />
          )}
          {t.profile.privacyTitle}
        </CardTitle>
        <CardDescription>
          {isPublic ? t.profile.publicNote : t.profile.privateNote}
        </CardDescription>
      </CardHeader>

      <CardContent className="grid gap-4">
        <p className="text-xs leading-relaxed text-muted-foreground">
          {t.profile.privacyHint}
        </p>

        {handle ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">
              {t.profile.publicLinkLabel}:
            </span>
            <Link
              href={`/u/${handle}`}
              className="inline-flex items-center gap-1 text-sm font-medium underline underline-offset-2"
            >
              /u/{handle}
              <ExternalLink aria-hidden className="size-3.5" />
            </Link>

            <form action={toggleProfileVisibilityAction} className="ml-auto">
              <input
                type="hidden"
                name="isPublic"
                value={isPublic ? "0" : "1"}
              />
              <Button type="submit" size="sm" variant="outline">
                {isPublic ? t.profile.makePrivate : t.profile.makePublic}
              </Button>
            </form>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            {t.profile.publicNeedsHandle}
          </p>
        )}

        <details className="group">
          <summary className="inline-flex cursor-pointer list-none items-center text-xs font-medium text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
            {t.profile.handleTitle}
            {handle ? `: ${handle}` : ""}
          </summary>

          <form action={formAction} className="mt-2 grid gap-2 sm:max-w-sm">
            <Label htmlFor="profile-handle">{t.profile.handleTitle}</Label>
            <Input
              id="profile-handle"
              name="handle"
              required
              minLength={3}
              maxLength={24}
              pattern="[a-z0-9](?:[a-z0-9-]{1,22}[a-z0-9])?"
              defaultValue={handle ?? ""}
              placeholder={t.auth.handlePlaceholder}
              aria-invalid={Boolean(state.error)}
            />
            <p className="text-xs text-muted-foreground">
              {t.profile.handleHint}
            </p>

            {state.error ? (
              <p className="text-sm text-destructive">{state.error}</p>
            ) : null}

            {state.ok && !state.error ? (
              <Alert>
                <AlertDescription>{t.profile.handleSaved}</AlertDescription>
              </Alert>
            ) : null}

            <div>
              <Button type="submit" size="sm" disabled={pending}>
                {pending ? t.auth.pending : t.profile.handleUpdate}
              </Button>
            </div>
          </form>
        </details>
      </CardContent>
    </Card>
  );
}
