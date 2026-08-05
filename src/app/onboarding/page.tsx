import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { completeOnboarding } from "@/lib/actions/auth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Welcome" };

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-sm animate-fade-up">
        <p className="mb-2 text-center text-xs tracking-widest text-muted-foreground uppercase">
          Step 1 of 1
        </p>
        <h1 className="mb-2 text-center font-display text-3xl italic">
          Welcome, {user.user_metadata?.full_name?.split(" ")[0] ?? "there"}
        </h1>
        <p className="mb-10 text-center text-sm text-muted-foreground">
          Let&apos;s set up your closet. You can change this anytime.
        </p>

        <form action={completeOnboarding} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="username">Username</Label>
            <Input id="username" name="username" placeholder="e.g. mia.wears" autoComplete="off" />
          </div>

          <Button type="submit" size="lg" className="mt-2 w-full">
            Enter my closet
          </Button>
        </form>
      </div>
    </div>
  );
}
