import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ThemeToggle } from "@/components/app/theme-toggle";
import { ExtensionTokens } from "@/components/app/extension-tokens";
import { DefaultSizes } from "@/components/app/default-sizes";
import { SizeProfileSection } from "@/components/app/size-profile-section";
import { AutoSaveSection } from "@/components/app/auto-save-section";
import { DeleteAccountDialog } from "@/components/app/delete-account-dialog";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/actions/auth";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: tokens } = await supabase
    .from("extension_tokens")
    .select("*")
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false });

  const { data: profile } = await supabase.from("profiles").select("default_sizes").eq("id", user!.id).single();

  const [{ data: sizeProfiles }, { data: brandSizes }, { data: autoSaveSettings }] = await Promise.all([
    supabase.from("size_profiles").select("*").eq("user_id", user!.id),
    supabase.from("brand_sizes").select("*").eq("user_id", user!.id).order("created_at"),
    supabase.from("auto_save_settings").select("*").eq("user_id", user!.id).single(),
  ]);

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-6 font-display text-3xl italic">Settings</h1>

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-medium text-muted-foreground">Appearance</h2>
        <ThemeToggle />
      </section>

      <Separator className="my-8" />

      <section className="mb-8">
        <h2 className="mb-1 text-sm font-medium text-muted-foreground">Chrome extension</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Connect the Seen extension to save items from any site without leaving the page.
        </p>
        <ExtensionTokens tokens={tokens ?? []} />
      </section>

      <Separator className="my-8" />

      <section className="mb-8">
        <h2 className="mb-1 text-sm font-medium text-muted-foreground">Auto Save</h2>
        <AutoSaveSection initialSettings={autoSaveSettings ?? null} />
      </section>

      <Separator className="my-8" />

      <section className="mb-8">
        <h2 className="mb-1 text-sm font-medium text-muted-foreground">Size profile</h2>
        <SizeProfileSection initialSizeProfiles={sizeProfiles ?? []} initialBrandSizes={brandSizes ?? []} />
      </section>

      <Separator className="my-8" />

      <section className="mb-8">
        <h2 className="mb-1 text-sm font-medium text-muted-foreground">Default sizes</h2>
        <DefaultSizes defaultSizes={profile?.default_sizes ?? {}} />
      </section>

      <Separator className="my-8" />

      <section>
        <h2 className="mb-3 text-sm font-medium text-muted-foreground">Account</h2>
        <div className="flex flex-wrap gap-3">
          <form action={signOut}>
            <Button type="submit" variant="outline">
              Log out
            </Button>
          </form>
          <DeleteAccountDialog />
        </div>
      </section>
    </div>
  );
}
