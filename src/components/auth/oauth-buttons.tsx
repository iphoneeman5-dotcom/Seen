"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

function GoogleIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" {...props}>
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.48a5.55 5.55 0 0 1-2.4 3.64v3h3.87c2.27-2.09 3.57-5.17 3.57-8.83Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.9l-3.87-3c-1.08.72-2.45 1.15-4.08 1.15-3.13 0-5.79-2.12-6.74-4.96H1.27v3.1A11.99 11.99 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.26 14.29a7.2 7.2 0 0 1 0-4.58v-3.1H1.27a12 12 0 0 0 0 10.78l3.99-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.23 0 12 0 7.31 0 3.26 2.69 1.27 6.61l3.99 3.1C6.21 6.87 8.87 4.75 12 4.75Z"
      />
    </svg>
  );
}

function AppleIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M17.05 12.54c-.02-2.13 1.74-3.15 1.82-3.2-1-1.45-2.55-1.65-3.1-1.67-1.32-.13-2.58.78-3.25.78-.67 0-1.7-.76-2.8-.74-1.44.02-2.77.84-3.51 2.12-1.5 2.6-.38 6.45 1.08 8.56.71 1.03 1.56 2.2 2.67 2.16 1.07-.04 1.48-.7 2.77-.7 1.29 0 1.66.7 2.79.68 1.16-.02 1.89-1.05 2.6-2.09.82-1.19 1.15-2.35 1.17-2.41-.03-.01-2.22-.86-2.24-3.4ZM14.95 5.63c.59-.72.99-1.71.88-2.7-.85.03-1.89.57-2.5 1.28-.55.63-1.03 1.65-.9 2.62.94.07 1.9-.48 2.52-1.2Z" />
    </svg>
  );
}

export function OAuthButtons({ next }: { next?: string }) {
  const [loading, setLoading] = useState<"google" | "apple" | null>(null);
  const supabase = createClient();

  async function signIn(provider: "google" | "apple") {
    setLoading(provider);
    const redirectTo = new URL("/auth/callback", window.location.origin);
    if (next) redirectTo.searchParams.set("next", next);

    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: redirectTo.toString() },
    });

    if (error) {
      toast.error(error.message);
      setLoading(null);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Button
        variant="outline"
        size="lg"
        className="w-full justify-center"
        disabled={loading !== null}
        onClick={() => signIn("google")}
      >
        <GoogleIcon className="size-4" />
        {loading === "google" ? "Connecting…" : "Continue with Google"}
      </Button>
      <Button
        variant="outline"
        size="lg"
        className="w-full justify-center"
        disabled={loading !== null}
        onClick={() => signIn("apple")}
      >
        <AppleIcon className="size-4" />
        {loading === "apple" ? "Connecting…" : "Continue with Apple"}
      </Button>
    </div>
  );
}
