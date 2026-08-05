import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { initials, formatRelativeDate } from "@/lib/utils";
import { ProfileForm } from "@/components/app/profile-form";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: profile }, { count: itemCount }, { count: collectionCount }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user!.id).single(),
    supabase.from("items").select("*", { count: "exact", head: true }).eq("user_id", user!.id),
    supabase.from("collections").select("*", { count: "exact", head: true }).eq("user_id", user!.id),
  ]);

  if (!profile) return null;

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-6 font-display text-3xl italic">Profile</h1>

      <div className="mb-8 flex items-center gap-4">
        <Avatar className="size-16">
          <AvatarImage src={profile.avatar_url ?? undefined} />
          <AvatarFallback className="text-lg">{initials(profile.full_name, profile.email)}</AvatarFallback>
        </Avatar>
        <div>
          <p className="font-medium">{profile.full_name ?? "Your closet"}</p>
          <p className="text-sm text-muted-foreground">{profile.email}</p>
          <p className="text-xs text-muted-foreground">Member since {formatRelativeDate(profile.created_at)}</p>
        </div>
      </div>

      <div className="mb-8 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-border p-4">
          <p className="text-2xl font-semibold">{itemCount ?? 0}</p>
          <p className="text-sm text-muted-foreground">Items saved</p>
        </div>
        <div className="rounded-2xl border border-border p-4">
          <p className="text-2xl font-semibold">{collectionCount ?? 0}</p>
          <p className="text-sm text-muted-foreground">Collections</p>
        </div>
      </div>

      <ProfileForm profile={profile} />
    </div>
  );
}
