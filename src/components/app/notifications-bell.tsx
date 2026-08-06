"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bell, TrendingDown, TrendingUp, PackageCheck, PackageX, Sparkles, PackageMinus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { markNotificationRead, markAllNotificationsRead } from "@/lib/actions/notifications";
import { formatRelativeDate, cn } from "@/lib/utils";
import type { Notification } from "@/types/database";

const TYPE_ICON: Record<Notification["type"], React.ElementType> = {
  price_drop: TrendingDown,
  price_increase: TrendingUp,
  back_in_stock: PackageCheck,
  low_stock: PackageMinus,
  new_color: Sparkles,
  sold_out: PackageX,
};

export function NotificationsBell({ initialNotifications }: { initialNotifications: Notification[] }) {
  const router = useRouter();
  const [notifications, setNotifications] = useState(initialNotifications);
  const [, startTransition] = useTransition();

  const unreadCount = notifications.filter((n) => !n.read_at).length;

  function handleOpenNotification(notification: Notification) {
    if (!notification.read_at) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === notification.id ? { ...n, read_at: new Date().toISOString() } : n))
      );
      startTransition(() => markNotificationRead(notification.id));
    }
    if (notification.item_id) router.push(`/item/${notification.item_id}`);
  }

  function handleMarkAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() })));
    startTransition(() => markAllNotificationsRead());
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Notifications" className="relative">
          <Bell className="size-4.5" strokeWidth={1.5} />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 flex size-2 items-center justify-center rounded-full bg-brand" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <div className="flex items-center justify-between px-2.5 py-1.5">
          <p className="text-sm font-medium">Notifications</p>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              Mark all read
            </button>
          )}
        </div>
        <DropdownMenuSeparator />
        {notifications.length === 0 ? (
          <p className="px-2.5 py-6 text-center text-xs text-muted-foreground">
            No notifications yet — follow an item&apos;s price or stock to get alerts here.
          </p>
        ) : (
          <div className="flex max-h-80 flex-col overflow-y-auto">
            {notifications.map((notification) => {
              const Icon = TYPE_ICON[notification.type];
              return (
                <button
                  key={notification.id}
                  onClick={() => handleOpenNotification(notification)}
                  className={cn(
                    "flex items-start gap-2.5 px-2.5 py-2.5 text-left text-sm transition-colors hover:bg-secondary/60",
                    !notification.read_at && "bg-secondary/30"
                  )}
                >
                  <Icon className="mt-0.5 size-4 shrink-0 text-brand" strokeWidth={1.75} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{notification.title}</p>
                    {notification.body && (
                      <p className="truncate text-xs text-muted-foreground">{notification.body}</p>
                    )}
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {formatRelativeDate(notification.created_at)}
                    </p>
                  </div>
                  {!notification.read_at && <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand" />}
                </button>
              );
            })}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
