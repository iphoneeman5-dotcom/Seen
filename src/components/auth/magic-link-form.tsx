"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { magicLinkSchema, type MagicLinkInput } from "@/lib/validation/auth";

export function MagicLinkForm({ next }: { next?: string }) {
  const supabase = createClient();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<MagicLinkInput>({
    resolver: zodResolver(magicLinkSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: MagicLinkInput) {
    setFormError(null);

    const redirectTo = new URL("/auth/callback", window.location.origin);
    redirectTo.searchParams.set("next", next ?? "/dashboard");

    const { error } = await supabase.auth.signInWithOtp({
      email: values.email,
      options: { emailRedirectTo: redirectTo.toString(), shouldCreateUser: true },
    });

    if (error) {
      setFormError(error.message);
      return;
    }

    setSentTo(values.email);
  }

  if (sentTo) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl bg-secondary/60 px-5 py-8 text-center">
        <Mail className="size-6 text-muted-foreground" strokeWidth={1.5} />
        <p className="text-sm">
          We sent a sign-in link to <span className="font-medium">{sentTo}</span>. Open it on this device to
          continue.
        </p>
        <button
          type="button"
          onClick={() => setSentTo(null)}
          className="text-xs text-muted-foreground underline underline-offset-2"
        >
          Use a different email
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="magic-email">Email</Label>
        <Input
          id="magic-email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          {...form.register("email")}
        />
        {form.formState.errors.email && (
          <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>
        )}
      </div>

      {formError && (
        <div className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">{formError}</div>
      )}

      <Button type="submit" size="lg" variant="outline" className="w-full justify-center" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Sending…" : "Email me a sign-in link"}
      </Button>
    </form>
  );
}
