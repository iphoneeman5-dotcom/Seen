"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, Search, Heart, FolderHeart, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Closet", icon: LayoutGrid },
  { href: "/search", label: "Search", icon: Search },
  { href: "/collections", label: "Collections", icon: FolderHeart },
  { href: "/saved", label: "Favorites", icon: Heart },
];

export function MobileNav({ onUpload }: { onUpload: () => void }) {
  const pathname = usePathname();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-border bg-background/90 px-2 pt-2 backdrop-blur-lg sm:hidden"
      style={{ paddingBottom: "calc(0.5rem + env(safe-area-inset-bottom))" }}
    >
      {NAV.slice(0, 2).map((item) => (
        <MobileNavLink key={item.href} item={item} active={pathname === item.href} />
      ))}
      <button
        onClick={onUpload}
        aria-label="Save item"
        className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md active:scale-95"
      >
        <Plus className="size-5" />
      </button>
      {NAV.slice(2).map((item) => (
        <MobileNavLink key={item.href} item={item} active={pathname === item.href} />
      ))}
    </nav>
  );
}

function MobileNavLink({
  item,
  active,
}: {
  item: { href: string; label: string; icon: React.ElementType };
  active: boolean;
}) {
  return (
    <Link
      href={item.href}
      className={cn(
        "flex flex-col items-center gap-1 px-3 py-1.5 text-[10px] font-medium",
        active ? "text-foreground" : "text-muted-foreground"
      )}
    >
      <item.icon className="size-5" strokeWidth={active ? 2 : 1.5} />
      {item.label}
    </Link>
  );
}
