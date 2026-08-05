"use client";

import { useState } from "react";
import { Sidebar } from "@/components/app/sidebar";
import { Topbar } from "@/components/app/topbar";
import { MobileNav } from "@/components/app/mobile-nav";
import { UploadItemDialog } from "@/components/dashboard/upload-item-dialog";
import type { Profile, Collection } from "@/types/database";

export function AppShell({
  profile,
  collections,
  children,
}: {
  profile: Profile;
  collections: Collection[];
  children: React.ReactNode;
}) {
  const [uploadOpen, setUploadOpen] = useState(false);

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar profile={profile} onUpload={() => setUploadOpen(true)} />
        <main className="flex-1 px-6 py-6 pb-24 sm:pb-6">{children}</main>
      </div>
      <MobileNav />
      <UploadItemDialog open={uploadOpen} onOpenChange={setUploadOpen} collections={collections} />
    </div>
  );
}
