import Link from "next/link";
import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Sign up" };

export default function SignupPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm animate-fade-up">
        <Link href="/" className="mb-10 block text-center font-display text-3xl italic">
          Seen
        </Link>
        <h1 className="mb-1 text-center text-xl font-medium">Create your closet</h1>
        <p className="mb-8 text-center text-sm text-muted-foreground">
          One closet. Every device.
        </p>
        <AuthForm mode="signup" />
        <p className="mt-8 text-center text-xs text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="underline underline-offset-2">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
