import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { eq, and } from "drizzle-orm";

import { db, sql } from "@/db";
import { photos, places } from "@/db/schema";
import { loadCatalog } from "@/lib/catalog/load";
import { photoCredit, type CatalogPlace } from "@/lib/catalog/schema";
import { isStorageConfigured, putObject } from "@/lib/storage";

const USER_AGENT =
  "urme-catalog/0.1 (https://github.com/nightrunner91/urme; catalog seed)";

const THUMB_WIDTH = 1600;

type CommonsImageInfo = {
  thumburl: string;
  thumbwidth: number;
  thumbheight: number;
  descriptionurl: string;
  extmetadata?: {
    LicenseShortName?: { value: string };
    LicenseUrl?: { value: string };
    Artist?: { value: string };
  };
};

type CommonsResponse = {
  query?: {
    pages?: Record<
      string,
      {
        imageinfo?: CommonsImageInfo[];
        missing?: string;
      }
    >;
  };
};

function normalizeLicense(value: string): string {
  return value.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}

async function fetchCommonsImage(file: string): Promise<CommonsImageInfo> {
  const url = new URL("https://commons.wikimedia.org/w/api.php");
  url.searchParams.set("action", "query");
  url.searchParams.set("format", "json");
  url.searchParams.set("prop", "imageinfo");
  url.searchParams.set("iiprop", "url|size|extmetadata");
  url.searchParams.set("iiurlwidth", String(THUMB_WIDTH));
  url.searchParams.set("titles", file);

  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT },
  });

  if (!response.ok) {
    throw new Error(`Commons API responded ${response.status} for ${file}`);
  }

  const data = (await response.json()) as CommonsResponse;
  const page = Object.values(data.query?.pages ?? {})[0];
  const image = page?.imageinfo?.[0];

  if (!image?.thumburl) {
    throw new Error(`Commons file not found: ${file}`);
  }

  return image;
}

function extensionFor(url: string): string {
  const match = new URL(url).pathname.match(/\.([a-zA-Z0-9]+)$/);
  return (match?.[1] ?? "jpg").toLowerCase();
}

function contentTypeFor(extension: string): string {
  if (extension === "png") return "image/png";
  if (extension === "webp") return "image/webp";
  if (extension === "avif") return "image/avif";
  return "image/jpeg";
}

async function uploadPhoto(
  place: CatalogPlace,
  placeId: string,
  force: boolean,
  local: boolean,
): Promise<string | null> {
  if (!place.photo) {
    return null;
  }

  const [existing] = await db
    .select({ id: photos.id, storageKey: photos.storageKey })
    .from(photos)
    .where(
      and(
        eq(photos.placeId, placeId),
        eq(photos.sourceUrl, place.photo.sourceUrl),
      ),
    )
    .limit(1);

  if (existing && !force) {
    return existing.id;
  }

  const image = await fetchCommonsImage(place.photo.commonsFile);
  const remoteLicense = normalizeLicense(
    image.extmetadata?.LicenseShortName?.value ?? "",
  );

  if (
    remoteLicense.toLowerCase() !== place.photo.license.trim().toLowerCase()
  ) {
    throw new Error(
      `${place.slug}: licence mismatch, catalog says "${place.photo.license}", Commons says "${remoteLicense}"`,
    );
  }

  const extension = extensionFor(image.thumburl);
  const storageKey = `catalog/${place.slug}.${extension}`;
  const download = await fetch(image.thumburl, {
    headers: { "User-Agent": USER_AGENT },
  });

  if (!download.ok) {
    throw new Error(
      `${place.slug}: failed to download Commons image (${download.status})`,
    );
  }

  const bytes = new Uint8Array(await download.arrayBuffer());

  if (local) {
    // Local development without object storage: write the file into public/
    // and let /media serve it from disk when S3 is not configured.
    const dir = path.join(process.cwd(), "public", "catalog-photos");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, `${place.slug}.${extension}`), bytes);
  } else {
    await putObject(storageKey, bytes, contentTypeFor(extension));
  }

  const values = {
    placeId,
    userId: null,
    storageKey,
    width: image.thumbwidth,
    height: image.thumbheight,
    attribution: photoCredit(place.photo),
    license: place.photo.license,
    sourceUrl: place.photo.sourceUrl,
  };

  if (existing) {
    await db.update(photos).set(values).where(eq(photos.id, existing.id));
    return existing.id;
  }

  const [inserted] = await db
    .insert(photos)
    .values(values)
    .returning({ id: photos.id });

  return inserted.id;
}

async function seedPlace(
  place: CatalogPlace,
  force: boolean,
  skipPhotos: boolean,
  local: boolean,
): Promise<boolean> {
  const [row] = await db
    .insert(places)
    .values({
      slug: place.slug,
      ownerId: null,
      name: place.name,
      nameRu: place.nameRu ?? null,
      category: place.category,
      lat: place.lat,
      lng: place.lng,
      address: place.address ?? null,
      openingHours: place.openingHours ?? null,
      website: place.website ?? null,
      description: place.description,
      source: place.source,
      sourceUrl: place.sourceUrl,
      license: place.license,
    })
    .onConflictDoUpdate({
      target: places.slug,
      set: {
        name: place.name,
        nameRu: place.nameRu ?? null,
        category: place.category,
        lat: place.lat,
        lng: place.lng,
        address: place.address ?? null,
        openingHours: place.openingHours ?? null,
        website: place.website ?? null,
        description: place.description,
        source: place.source,
        sourceUrl: place.sourceUrl,
        license: place.license,
        updatedAt: new Date(),
      },
    })
    .returning({ id: places.id, coverPhotoId: places.coverPhotoId });

  if (skipPhotos || !place.photo) {
    return false;
  }

  const photoId = await uploadPhoto(place, row.id, force, local);

  if (photoId && row.coverPhotoId !== photoId) {
    await db
      .update(places)
      .set({ coverPhotoId: photoId })
      .where(eq(places.id, row.id));
  }

  return photoId !== null;
}

async function main() {
  const force = process.argv.includes("--force");
  const skipPhotos = process.argv.includes("--skip-photos");
  const local = process.argv.includes("--local-photos");
  const catalog = await loadCatalog();

  if (catalog.length < 25 || catalog.length > 30) {
    throw new Error(
      `Catalog must contain 25-30 places, found ${catalog.length}`,
    );
  }

  if (!skipPhotos && !local && !isStorageConfigured()) {
    throw new Error(
      "Object storage is not configured. Set S3_* variables or pass --skip-photos.",
    );
  }

  let uploaded = 0;
  let skipped = 0;

  for (const place of catalog) {
    const hasPhoto = await seedPlace(place, force && !skipPhotos, skipPhotos, local);

    if (hasPhoto) uploaded += 1;
    else skipped += 1;
  }

  console.log(
    `Catalog seeded: ${catalog.length} places, ${uploaded} with photos, ${skipped} without photos.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await sql.end();
  });
