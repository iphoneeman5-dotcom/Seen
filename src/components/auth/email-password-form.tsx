"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, type FieldErrors, type FieldValues, type Path, type UseFormRegister } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginSchema, signupSchema, type LoginInput, type SignupInput } from "@/lib/validation/auth";

function PasswordField<TFieldValues extends FieldValues>({
  id,
  label,
  autoComplete,
  register,
  error,
  show,
  onToggleShow,
  rightSlot,
}: {
  id: Path<TFieldValues>;
  label: string;
  autoComplete: string;
  register: UseFormRegister<TFieldValues>;
  error?: string;
  show: boolean;
  onToggleShow: () => void;
  rightSlot?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <Label htmlFor={id}>{label}</Label>
        {rightSlot}
      </div>
      <div className="relative">
        <Input
          id={id}
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          placeholder="••••••••"
          className="pr-10"
          {...register(id)}
        />
        <button
          type="button"
          onClick={onToggleShow}
          className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function FormError({
  message,
  onResend,
  resending,
}: {
  message: string;
  onResend?: () => void;
  resending?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
      <span>{message}</span>
      {onResend && (
        <button type="button" onClick={onResend} disabled={resending} className="shrink-0 underline underline-offset-2">
          {resending ? "Sending…" : "Resend"}
        </button>
      )}
    </div>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const supabase = createClient();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [resending, setResending] = useState(false);

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const errors = form.formState.errors as FieldErrors<LoginInput>;

  async function onSubmit(values: LoginInput) {
    setFormError(null);
    setNeedsConfirmation(false);

    const { error } = await supabase.auth.signInWithPassword(values);

    if (error) {
      if (error.message.toLowerCase().includes("email not confirmed")) {
        setFormError("Confirm your email before logging in — check your inbox for the link.");
        setNeedsConfirmation(true);
      } else {
        setFormError("Incorrect email or password.");
      }
      return;
    }

    router.push(next ?? "/dashboard");
    router.refresh();
  }

  async function resendConfirmation() {
    const email = form.getValues("email");
    if (!email) return;
    setResending(true);
    await supabase.auth.resend({ type: "signup", email });
    setResending(false);
    setFormError("Confirmation email resent — check your inbox.");
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" {...form.register("email")} />
        {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
      </div>

      <PasswordField
        id="password"
        label="Password"
        autoComplete="current-password"
        register={form.register}
        error={errors.password?.message}
        show={showPassword}
        onToggleShow={() => setShowPassword((v) => !v)}
        rightSlot={
          <Link href="/forgot-password" className="text-xs text-muted-foreground underline underline-offset-2">
            Forgot password?
          </Link>
        }
      />

      {formError && (
        <FormError message={formError} onResend={needsConfirmation ? resendConfirmation : undefined} resending={resending} />
      )}

      <Button type="submit" size="lg" className="w-full justify-center" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Logging in…" : "Log in"}
      </Button>
    </form>
  );
}

export function SignupForm({ next }: { next?: string }) {
  const router = useRouter();
  const supabase = createClient();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
    defaultValues: { email: "", password: "", confirmPassword: "" },
  });
  const errors = form.formState.errors as FieldErrors<SignupInput>;

  async function onSubmit(values: SignupInput) {
    setFormError(null);

    const redirectTo = new URL("/auth/callback", window.location.origin);
    redirectTo.searchParams.set("next", next ?? "/dashboard");

    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: { emailRedirectTo: redirectTo.toString() },
    });

    if (error) {
      setFormError(
        error.message.toLowerCase().includes("already registered")
          ? "An account with that email already exists — try logging in instead."
          : error.message
      );
      return;
    }

    if (data.session) {
      // Email confirmations are off for this project — session created immediately.
      router.push(next ?? "/dashboard");
      router.refresh();
      return;
    }

    router.push(`/signup/check-email?email=${encodeURIComponent(values.email)}`);
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" {...form.register("email")} />
        {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
      </div>

      <PasswordField
        id="password"
        label="Password"
        autoComplete="new-password"
        register={form.register}
        error={errors.password?.message}
        show={showPassword}
        onToggleShow={() => setShowPassword((v) => !v)}
      />

      <PasswordField
        id="confirmPassword"
        label="Confirm password"
        autoComplete="new-password"
        register={form.register}
        error={errors.confirmPassword?.message}
        show={showPassword}
        onToggleShow={() => setShowPassword((v) => !v)}
      />

      {formError && <FormError message={formError} />}

      <Button type="submit" size="lg" className="w-full justify-center" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Creating account…" : "Create account"}
      </Button>
    </form>
  );
}
