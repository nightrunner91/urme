"use client";

import { useState } from "react";

import { authClient } from "@/lib/auth-client";
import { t } from "@/lib/i18n";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function GoogleSignInButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setPending(true);
    setError(null);

    const { error: authError } = await authClient.signIn.social({
      provider: "google",
      callbackURL: "/profile",
    });

    if (authError) {
      setError(t.authErrors.unknown);
      setPending(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={handleClick}
        disabled={pending}
      >
        {pending ? t.auth.pending : t.auth.googleSubmit}
      </Button>
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}
