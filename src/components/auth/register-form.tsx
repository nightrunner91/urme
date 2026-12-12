"use client";

import Link from "next/link";
import { useActionState } from "react";

import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { registerAction, type AuthFormState } from "@/lib/actions/auth";
import { t } from "@/lib/i18n";

export function RegisterForm({ googleEnabled }: { googleEnabled: boolean }) {
  const [state, formAction, isPending] = useActionState<AuthFormState, FormData>(
    registerAction,
    {},
  );

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>{t.auth.registerTitle}</CardTitle>
        <CardDescription>{t.auth.registerSubtitle}</CardDescription>
      </CardHeader>

      <CardContent className="grid gap-4">
        {state.error ? (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        ) : null}

        <form id="register-form" action={formAction} className="grid gap-3">
          <div className="grid gap-2">
            <Label htmlFor="name">{t.auth.name}</Label>
            <Input
              id="name"
              name="name"
              autoComplete="name"
              required
              minLength={2}
              placeholder={t.auth.namePlaceholder}
              defaultValue={state.values?.name}
              aria-invalid={Boolean(state.fieldErrors?.name)}
            />
            {state.fieldErrors?.name ? (
              <p className="text-sm text-destructive">{state.fieldErrors.name}</p>
            ) : null}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="handle">{t.auth.handle}</Label>
            <Input
              id="handle"
              name="handle"
              autoComplete="username"
              required
              minLength={3}
              maxLength={24}
              pattern="[a-z0-9](?:[a-z0-9-]{1,22}[a-z0-9])?"
              placeholder={t.auth.handlePlaceholder}
              defaultValue={state.values?.handle}
              aria-invalid={Boolean(state.fieldErrors?.handle)}
            />
            <p className="text-xs text-muted-foreground">{t.auth.handleHint}</p>
            {state.fieldErrors?.handle ? (
              <p className="text-sm text-destructive">
                {state.fieldErrors.handle}
              </p>
            ) : null}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="email">{t.auth.email}</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder={t.auth.emailPlaceholder}
              defaultValue={state.values?.email}
              aria-invalid={Boolean(state.fieldErrors?.email)}
            />
            {state.fieldErrors?.email ? (
              <p className="text-sm text-destructive">{state.fieldErrors.email}</p>
            ) : null}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="password">{t.auth.password}</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              placeholder={t.auth.passwordPlaceholder}
              aria-invalid={Boolean(state.fieldErrors?.password)}
            />
            {state.fieldErrors?.password ? (
              <p className="text-sm text-destructive">
                {state.fieldErrors.password}
              </p>
            ) : null}
          </div>
        </form>
      </CardContent>

      <CardFooter className="grid gap-4">
        <Button type="submit" form="register-form" disabled={isPending}>
          {isPending ? t.auth.pending : t.auth.registerSubmit}
        </Button>

        {googleEnabled ? (
          <>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              {t.auth.orDivider}
              <span className="h-px flex-1 bg-border" />
            </div>
            <GoogleSignInButton />
          </>
        ) : null}

        <p className="text-center text-sm text-muted-foreground">
          {t.auth.haveAccount}{" "}
          <Link href="/login" className="font-medium text-foreground underline">
            {t.auth.toLogin}
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
