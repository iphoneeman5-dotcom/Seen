import Link from "next/link";
import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm animate-fade-up">
        <Link href="/" className="mb-10 block text-center font-display text-3xl italic">
          Seen
        </Link>
        <h1 className="mb-1 text-center text-xl font-medium">Welcome back</h1>
        <p className="mb-8 text-center text-sm text-muted-foreground">
          Your closet, wherever you left it.
        </p>
        <AuthForm mode="login" next={next} />
        <p className="mt-8 text-center text-xs text-muted-foreground">
          New to Seen?{" "}
          <Link href="/signup" className="underline underline-offset-2">
            Create an account
          </Link>
          <span className="mx-1.5">·</span>
          By continuing you agree to our{" "}
          <Link href="/terms" className="underline underline-offset-2">
            Terms
          </Link>
        </p>
      </div>
    </div>
  );
}
