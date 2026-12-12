"use client";

import Link from "next/link";
import { useActionState } from "react";

import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginAction, type AuthFormState } from "@/lib/actions/auth";
import { t } from "@/lib/i18n";

export function LoginForm({ googleEnabled }: { googleEnabled: boolean }) {
  const [state, formAction, isPending] = useActionState<AuthFormState, FormData>(
    loginAction,
    {},
  );

  return (
    <div>
      <p className="label-mono">{t.auth.loginTitle}</p>
      <h1 className="mt-2 font-heading text-[2rem] leading-[1.05] tracking-[-0.02em]">
        {t.auth.loginSubtitle}
      </h1>

      <form action={formAction} className="mt-8 grid gap-5">
        {state.error ? (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        ) : null}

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
            autoComplete="current-password"
            required
            placeholder={t.auth.passwordPlaceholder}
            aria-invalid={Boolean(state.fieldErrors?.password)}
          />
          {state.fieldErrors?.password ? (
            <p className="text-sm text-destructive">
              {state.fieldErrors.password}
            </p>
          ) : null}
        </div>

        <Button type="submit" disabled={isPending} className="mt-1 w-full">
          {isPending ? t.auth.pending : t.auth.loginSubmit}
        </Button>
      </form>

      <div className="mt-6 grid gap-4">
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

        <p className="text-sm text-muted-foreground">
          {t.auth.noAccount}{" "}
          <Link href="/register" className="hairline-link font-medium text-foreground">
            {t.auth.toRegister}
          </Link>
        </p>
      </div>
    </div>
  );
}
