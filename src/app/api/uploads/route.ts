import { randomUUID } from "node:crypto";

import {
  buildUploadKey,
  UPLOAD_URL_TTL_SECONDS,
} from "@/lib/photos/rules";
import { getSession } from "@/lib/session";
import { isStorageConfigured, presignPut } from "@/lib/storage";
import { uploadRequestSchema } from "@/lib/validation/photos";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getSession();

  if (!session?.user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = uploadRequestSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  if (!isStorageConfigured()) {
    return Response.json(
      { error: "Object storage is not configured" },
      { status: 503 },
    );
  }

  const key = buildUploadKey(
    session.user.id,
    parsed.data.contentType,
    randomUUID(),
  );

  try {
    const uploadUrl = await presignPut(
      key,
      parsed.data.contentType,
      UPLOAD_URL_TTL_SECONDS,
    );

    return Response.json(
      {
        key,
        uploadUrl,
        expiresIn: UPLOAD_URL_TTL_SECONDS,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Could not create an upload URL" },
      { status: 500 },
    );
  }
}
