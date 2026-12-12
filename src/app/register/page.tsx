import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { RegisterForm } from "@/components/auth/register-form";
import { getSession } from "@/lib/session";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: t.auth.registerTitle,
};

export default async function RegisterPage() {
  const session = await getSession();

  if (session?.user) {
    redirect("/profile");
  }

  const googleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12">
      <RegisterForm googleEnabled={googleEnabled} />
    </div>
  );
}
