import { readFile } from "node:fs/promises";
import path from "node:path";

import { getObject, isStorageConfigured } from "@/lib/storage";

const ALLOWED_PREFIXES = ["catalog/", "uploads/"];

const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
};

function contentTypeFor(key: string): string {
  const extension = key.split(".").pop()?.toLowerCase() ?? "";
  return CONTENT_TYPES[extension] ?? "application/octet-stream";
}

// Local development without object storage: catalog photos are seeded into
// public/catalog-photos by `db:seed:catalog --local-photos`.
async function localCatalogPhoto(key: string): Promise<Uint8Array | null> {
  if (isStorageConfigured() || !key.startsWith("catalog/")) return null;

  try {
    return await readFile(
      path.join(process.cwd(), "public", "catalog-photos", path.basename(key)),
    );
  } catch {
    return null;
  }
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string[] }> },
) {
  const { key: segments } = await params;
  const key = segments.join("/");

  if (
    segments.some((segment) => segment === ".." || segment.includes("\\")) ||
    !ALLOWED_PREFIXES.some((prefix) => key.startsWith(prefix))
  ) {
    return new Response("Not found", { status: 404 });
  }

  if (!isStorageConfigured()) {
    const local = await localCatalogPhoto(key);

    if (local) {
      return new Response(new Uint8Array(local), {
        headers: {
          "Content-Type": contentTypeFor(key),
          "Cache-Control": "public, max-age=3600",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    return new Response("Not found", { status: 404 });
  }

  const object = await getObject(key);

  if (!object) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(object.body, {
    headers: {
      "Content-Type": object.contentType ?? contentTypeFor(key),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
