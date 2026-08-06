import Link from "next/link";
import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm animate-fade-up">
        <Link href="/" className="mb-10 block text-center font-display text-3xl italic">
          Seen
        </Link>
        <h1 className="mb-1 text-center text-xl font-medium">Reset your password</h1>
        <p className="mb-8 text-center text-sm text-muted-foreground">
          Enter the email on your account and we&apos;ll send a link to reset it.
        </p>
        <ForgotPasswordForm />
        <p className="mt-8 text-center text-xs text-muted-foreground">
          <Link href="/login" className="underline underline-offset-2">
            Back to login
          </Link>
        </p>
      </div>
    </div>
  );
}
