"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";

import { Button } from "@/components/ui/button";

export function ShareLink({ label, copied }: { label: string; copied: string }) {
  const [done, setDone] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setDone(true);
      window.setTimeout(() => setDone(false), 2200);
    } catch {
      setDone(false);
    }
  }

  return (
    <Button type="button" variant="outline" onClick={copy}>
      {done ? <Check aria-hidden /> : <Link2 aria-hidden />}
      {done ? copied : label}
    </Button>
  );
}
