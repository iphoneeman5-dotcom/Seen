"use client";

import { useRouter } from "next/navigation";
import { Bell, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { signOut } from "@/lib/actions/auth";
import { initials } from "@/lib/utils";
import type { Profile } from "@/types/database";

export function Topbar({ profile, onUpload }: { profile: Profile; onUpload?: () => void }) {
  const router = useRouter();

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-border bg-background/80 px-6 py-4 backdrop-blur-lg">
      <div />
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={onUpload}>
          <Plus className="size-4" />
          Save item
        </Button>
        <Button variant="ghost" size="icon" aria-label="Notifications">
          <Bell className="size-4.5" strokeWidth={1.5} />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="ml-1 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/40">
              <Avatar>
                <AvatarImage src={profile.avatar_url ?? undefined} alt={profile.full_name ?? profile.email} />
                <AvatarFallback>{initials(profile.full_name, profile.email)}</AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <div className="px-2.5 py-1.5">
              <p className="text-sm font-medium">{profile.full_name ?? "Your closet"}</p>
              <p className="text-xs text-muted-foreground">{profile.email}</p>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/profile")}>Profile</DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/settings")}>Settings</DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/settings#extension")}>
              Extension tokens
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={() => signOut()}>
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
