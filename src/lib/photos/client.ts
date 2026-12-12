import {
  MAX_PHOTO_SIDE,
  fitDimensions,
  type PhotoContentType,
} from "@/lib/photos/rules";

export type PreparedPhoto = {
  blob: Blob;
  width: number;
  height: number;
  contentType: PhotoContentType;
};

/**
 * Re-encode a photo in the browser: EXIF metadata (including GPS) is dropped
 * and the longest side is capped at 1600 px.
 */
export async function preparePhoto(file: File): Promise<PreparedPhoto> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });

  try {
    const target = fitDimensions(bitmap.width, bitmap.height, MAX_PHOTO_SIDE);
    const canvas = document.createElement("canvas");
    canvas.width = target.width;
    canvas.height = target.height;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Canvas is not available");
    }

    context.drawImage(bitmap, 0, 0, target.width, target.height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", 0.85);
    });

    if (!blob) {
      throw new Error("Could not encode the photo");
    }

    return {
      blob,
      width: target.width,
      height: target.height,
      contentType: "image/jpeg",
    };
  } finally {
    bitmap.close();
  }
}

type UploadResponse = {
  key: string;
  uploadUrl: string;
};

async function readError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error ?? `HTTP ${response.status}`;
  } catch {
    return `HTTP ${response.status}`;
  }
}

export async function uploadVisitPhoto({
  file,
  placeId,
  visitId,
}: {
  file: File;
  placeId: string;
  visitId: string;
}): Promise<void> {
  const prepared = await preparePhoto(file);

  const upload = await fetch("/api/uploads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contentType: prepared.contentType }),
  });

  if (!upload.ok) {
    throw new Error(await readError(upload));
  }

  const { key, uploadUrl } = (await upload.json()) as UploadResponse;

  const put = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": prepared.contentType },
    body: prepared.blob,
  });

  if (!put.ok) {
    throw new Error(`Storage responded ${put.status}`);
  }

  const confirm = await fetch("/api/photos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      key,
      placeId,
      visitId,
      width: prepared.width,
      height: prepared.height,
    }),
  });

  if (!confirm.ok) {
    throw new Error(await readError(confirm));
  }
}
