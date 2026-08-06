import Link from "next/link";
import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { ResendConfirmationButton } from "@/components/auth/resend-confirmation-button";

export const metadata: Metadata = { title: "Check your email" };

export default async function CheckEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const { email } = await searchParams;

  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-16 text-center">
      <div className="w-full max-w-sm animate-fade-up">
        <Link href="/" className="mb-10 block text-center font-display text-3xl italic">
          Seen
        </Link>
        <div className="mx-auto mb-6 flex size-14 items-center justify-center rounded-2xl bg-secondary">
          <Mail className="size-6" strokeWidth={1.5} />
        </div>
        <h1 className="mb-2 text-xl font-medium">Check your email</h1>
        <p className="mb-8 text-sm text-muted-foreground">
          We sent a confirmation link to{" "}
          {email ? <span className="font-medium text-foreground">{email}</span> : "your inbox"}. Click it to
          activate your account.
        </p>
        {email && <ResendConfirmationButton email={email} />}
        <p className="mt-8 text-xs text-muted-foreground">
          Wrong email?{" "}
          <Link href="/signup" className="underline underline-offset-2">
            Sign up again
          </Link>
        </p>
      </div>
    </div>
  );
}
