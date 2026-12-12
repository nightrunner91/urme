"use server";

import { APIError } from "better-auth/api";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { user } from "@/db/schema";
import { auth } from "@/lib/auth";
import { t } from "@/lib/i18n";
import {
  loginSchema,
  registerSchema,
  type LoginInput,
  type RegisterInput,
} from "@/lib/validation/auth";

export type AuthFormState = {
  error?: string;
  fieldErrors?: Partial<Record<keyof RegisterInput, string>>;
  values?: Partial<RegisterInput>;
};

function firstError(
  issues: { path: PropertyKey[]; message: string }[],
): AuthFormState["fieldErrors"] {
  const fieldErrors: AuthFormState["fieldErrors"] = {};

  for (const issue of issues) {
    const field = issue.path[0];
    if (
      (field === "name" ||
        field === "handle" ||
        field === "email" ||
        field === "password") &&
      !fieldErrors[field]
    ) {
      fieldErrors[field] = issue.message;
    }
  }

  return fieldErrors;
}

function mapAuthError(error: unknown): string {
  if (error instanceof APIError) {
    const code = String(error.body?.code ?? "");

    if (code.includes("USER_ALREADY_EXISTS")) {
      return t.authErrors.userExists;
    }
    if (
      code.includes("INVALID_EMAIL_OR_PASSWORD") ||
      error.status === "UNAUTHORIZED"
    ) {
      return t.authErrors.invalidCredentials;
    }
    if (error.status === "TOO_MANY_REQUESTS") {
      return t.authErrors.rateLimited;
    }
    if (error.status === "UNPROCESSABLE_ENTITY") {
      return error.body?.message ?? t.authErrors.unknown;
    }
  }

  return t.authErrors.unknown;
}

export async function loginAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { fieldErrors: firstError(parsed.error.issues) };
  }

  try {
    await auth.api.signInEmail({
      body: {
        email: parsed.data.email,
        password: parsed.data.password,
      },
    });
  } catch (error) {
    return {
      error: mapAuthError(error),
      values: { email: parsed.data.email },
    };
  }

  redirect("/profile");
}

export async function registerAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const raw = {
    name: formData.get("name"),
    handle: formData.get("handle"),
    email: formData.get("email"),
    password: formData.get("password"),
  };

  const parsed = registerSchema.safeParse(raw);

  if (!parsed.success) {
    return {
      fieldErrors: firstError(parsed.error.issues),
      values: { name: String(raw.name ?? ""), handle: String(raw.handle ?? ""), email: String(raw.email ?? "") },
    };
  }

  const input: RegisterInput = parsed.data;

  const [existingHandle] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.handle, input.handle))
    .limit(1);

  if (existingHandle) {
    return {
      fieldErrors: { handle: t.validation.handleTaken },
      values: { name: input.name, handle: input.handle, email: input.email },
    };
  }

  try {
    await auth.api.signUpEmail({
      body: {
        name: input.name,
        email: input.email,
        password: input.password,
        handle: input.handle,
      },
    });
  } catch (error) {
    return {
      error: mapAuthError(error),
      values: { name: input.name, handle: input.handle, email: input.email },
    };
  }

  redirect("/profile");
}

export async function logoutAction() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/");
}

export type LoginFormState = AuthFormState & { values?: Partial<LoginInput> };
