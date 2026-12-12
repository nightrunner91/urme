import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { validateCatalogPlace, type CatalogPlace } from "./schema";

export const CATALOG_DIR = path.join(process.cwd(), "content", "catalog");

export async function loadCatalog(
  directory: string = CATALOG_DIR,
): Promise<CatalogPlace[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => entry.name)
    .sort();

  const places: CatalogPlace[] = [];

  for (const file of files) {
    const raw = await readFile(path.join(directory, file), "utf8");
    let parsed: unknown;

    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error(`${file}: invalid JSON`);
    }

    const place = validateCatalogPlace(parsed);

    if (`${place.slug}.json` !== file) {
      throw new Error(`${file}: file name must match slug ${place.slug}.json`);
    }

    places.push(place);
  }

  const seen = new Set<string>();

  for (const place of places) {
    if (seen.has(place.slug)) {
      throw new Error(`Duplicate catalog slug: ${place.slug}`);
    }
    seen.add(place.slug);
  }

  return places;
}
