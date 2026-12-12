import type { ReactNode } from "react";

import { BrandMark } from "@/components/brand/mark";
import { t } from "@/lib/i18n";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid flex-1 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-border/70 bg-ink p-12 text-primary-foreground lg:flex">
        <div className="flex items-center gap-3">
          <BrandMark size={30} />
          <span className="font-heading text-xl leading-none">
            {t.common.appName}
          </span>
        </div>

        <div className="relative z-10">
          <p className="label-mono text-primary-foreground/55">
            {t.common.cityTag}
          </p>
          <p className="mt-5 max-w-[19ch] font-heading text-[clamp(2.4rem,3.4vw,3.4rem)] leading-[1.02] tracking-[-0.03em]">
            {t.auth.asideTitle}
          </p>
          <p className="mt-5 max-w-[34ch] text-sm leading-relaxed text-primary-foreground/65">
            {t.auth.asideText}
          </p>
        </div>

        <p className="label-mono text-primary-foreground/45">
          {t.auth.asideNote}
        </p>

        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -right-20 size-[26rem] rounded-full border border-primary-foreground/10"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-10 -right-6 size-[17rem] rounded-full border border-dashed border-primary-foreground/15"
        />
      </aside>

      <div className="flex items-center justify-center px-5 py-12 lg:px-12">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}
