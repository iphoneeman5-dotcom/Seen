"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, Search, Heart, FolderHeart, Shirt, Settings, User } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Closet", icon: LayoutGrid },
  { href: "/search", label: "Search", icon: Search },
  { href: "/outfits", label: "Outfits", icon: Shirt },
  { href: "/collections", label: "Collections", icon: FolderHeart },
  { href: "/saved", label: "Favorites", icon: Heart },
];

const NAV_BOTTOM = [
  { href: "/profile", label: "Profile", icon: User },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-border px-4 py-6 sm:flex">
      <Link href="/dashboard" className="mb-8 px-2 font-display text-2xl italic">
        Seen
      </Link>
      <nav className="flex flex-1 flex-col gap-1">
        {NAV.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                active ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
              )}
            >
              <item.icon className="size-4.5" strokeWidth={1.75} />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="flex flex-col gap-1 border-t border-border pt-4">
        {NAV_BOTTOM.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                active ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
              )}
            >
              <item.icon className="size-4.5" strokeWidth={1.75} />
              {item.label}
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
