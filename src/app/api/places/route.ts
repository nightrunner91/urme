import type { NextRequest } from "next/server";

import { listCatalogPlaces } from "@/lib/places/catalog-query";
import { parsePlacesQuery } from "@/lib/places/query";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  let query;

  try {
    query = parsePlacesQuery(request.nextUrl.searchParams);
  } catch {
    return Response.json({ error: "Invalid query" }, { status: 400 });
  }

  const session = await getSession();
  const places = await listCatalogPlaces(query, session?.user?.id ?? null);

  return Response.json(
    { places, count: places.length },
    { headers: { "Cache-Control": "no-store" } },
  );
}
