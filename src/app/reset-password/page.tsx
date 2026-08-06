import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = { title: "Set a new password" };

export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Only reachable with an active recovery session, established by
  // /auth/callback after the user clicks the emailed reset link.
  if (!user) redirect("/forgot-password");

  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm animate-fade-up">
        <Link href="/" className="mb-10 block text-center font-display text-3xl italic">
          Seen
        </Link>
        <h1 className="mb-1 text-center text-xl font-medium">Set a new password</h1>
        <p className="mb-8 text-center text-sm text-muted-foreground">
          Choose something you haven&apos;t used before.
        </p>
        <ResetPasswordForm />
      </div>
    </div>
  );
}
