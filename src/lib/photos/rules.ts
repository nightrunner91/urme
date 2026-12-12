export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const MAX_PHOTO_SIDE = 1600;
export const MAX_PHOTOS_PER_VISIT = 8;
export const UPLOAD_URL_TTL_SECONDS = 600;

export const PHOTO_CONTENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type PhotoContentType = (typeof PHOTO_CONTENT_TYPES)[number];

const EXTENSIONS: Record<PhotoContentType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const CONTENT_TYPES_BY_EXTENSION: Record<string, PhotoContentType> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export function extensionForContentType(
  contentType: PhotoContentType,
): string {
  return EXTENSIONS[contentType];
}

/**
 * Uploads always live under the owner's prefix, so a key alone is enough to
 * check that the caller owns it.
 */
export function buildUploadKey(
  userId: string,
  contentType: PhotoContentType,
  id: string,
): string {
  return `uploads/${userId}/${id}.${extensionForContentType(contentType)}`;
}

export function isOwnedUploadKey(userId: string, key: string): boolean {
  if (!userId || userId.includes("/")) {
    return false;
  }

  if (key.includes("..") || key.includes("\\") || key.startsWith("/")) {
    return false;
  }

  const match = key.match(
    /^uploads\/([^/]+)\/[A-Za-z0-9-]+\.(jpg|jpeg|png|webp)$/,
  );

  return match?.[1] === userId;
}

export function contentTypeForKey(key: string): PhotoContentType | null {
  const extension = key.split(".").pop()?.toLowerCase() ?? "";
  return CONTENT_TYPES_BY_EXTENSION[extension] ?? null;
}

/** Scale an image down so its longest side is at most `maxSide`. */
export function fitDimensions(
  width: number,
  height: number,
  maxSide: number = MAX_PHOTO_SIDE,
): { width: number; height: number } {
  if (width <= 0 || height <= 0) {
    return { width: 0, height: 0 };
  }

  const longest = Math.max(width, height);

  if (longest <= maxSide) {
    return { width: Math.round(width), height: Math.round(height) };
  }

  const ratio = maxSide / longest;

  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}
