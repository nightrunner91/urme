"use client";

import dynamic from "next/dynamic";

import { Skeleton } from "@/components/ui/skeleton";

const CatalogExplorer = dynamic(
  () =>
    import("@/components/map/catalog-explorer").then(
      (module) => module.CatalogExplorer,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="grid gap-4">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-[54vh] min-h-[360px] w-full rounded-xl" />
      </div>
    ),
  },
);

export function CatalogMap({ isAuthenticated }: { isAuthenticated: boolean }) {
  return <CatalogExplorer isAuthenticated={isAuthenticated} />;
}
