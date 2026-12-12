import { z } from "zod";

import { t } from "@/lib/i18n";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email(t.validation.email);

export const passwordSchema = z
  .string()
  .min(8, t.validation.password)
  .max(128, t.validation.password);

export const handleSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9](?:[a-z0-9-]{1,22}[a-z0-9])?$/, t.validation.handleFormat);

export const nameSchema = z
  .string()
  .trim()
  .min(2, t.validation.name)
  .max(80, t.validation.name);

export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const registerSchema = z.object({
  name: nameSchema,
  handle: handleSchema,
  email: emailSchema,
  password: passwordSchema,
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
