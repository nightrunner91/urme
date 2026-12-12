import { z } from "zod";

import {
  MAX_PHOTO_BYTES,
  MAX_PHOTO_SIDE,
  PHOTO_CONTENT_TYPES,
} from "@/lib/photos/rules";

export const uploadRequestSchema = z.object({
  contentType: z.enum(PHOTO_CONTENT_TYPES),
});

export const photoConfirmSchema = z.object({
  key: z.string().trim().min(1).max(512),
  placeId: z.string().uuid(),
  visitId: z.string().uuid().optional(),
  width: z.number().int().positive().max(MAX_PHOTO_SIDE),
  height: z.number().int().positive().max(MAX_PHOTO_SIDE),
});

export const uploadedObjectLimits = {
  maxBytes: MAX_PHOTO_BYTES,
  maxSide: MAX_PHOTO_SIDE,
};

export type UploadRequestInput = z.infer<typeof uploadRequestSchema>;
export type PhotoConfirmInput = z.infer<typeof photoConfirmSchema>;
