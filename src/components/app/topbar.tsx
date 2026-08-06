"use client";

import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { NotificationsBell } from "@/components/app/notifications-bell";
import { signOut } from "@/lib/actions/auth";
import { initials } from "@/lib/utils";
import type { Profile, Notification } from "@/types/database";

export function Topbar({
  profile,
  onUpload,
  notifications,
}: {
  profile: Profile;
  onUpload?: () => void;
  notifications: Notification[];
}) {
  const router = useRouter();

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-border bg-background/80 px-4 py-4 backdrop-blur-lg sm:px-6">
      <div />
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={onUpload} className="hidden sm:inline-flex">
          <Plus className="size-4" />
          Save item
        </Button>
        <NotificationsBell initialNotifications={notifications} />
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
