import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app/app-shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [{ data: profile }, { data: collections }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase.from("collections").select("*").eq("user_id", user.id).order("position"),
  ]);

  if (!profile) redirect("/login");
  if (!profile.onboarded) redirect("/onboarding");

  return (
    <AppShell profile={profile} collections={collections ?? []}>
      {children}
    </AppShell>
  );
}
