import { getObject } from "@/lib/storage";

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
