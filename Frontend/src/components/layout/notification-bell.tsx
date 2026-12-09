"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { apiGet, apiList, apiPost } from "@/lib/api";
import type { NotificationRecord } from "@/lib/types";
import { fromNow } from "@/lib/format";
import { Menu, MenuItem, MenuLabel, MenuSeparator } from "@/components/ui/menu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export function entityPath(entityType?: string | null, entityId?: string | null): string | null {
  if (!entityType || !entityId) return null;
  const key = entityType.toLowerCase();
  if (key.includes("workorder")) return `/maintenance/work-orders/${entityId}`;
  if (key.includes("document")) return `/documents/${entityId}`;
  if (key.includes("equipment")) return `/assets/equipment/${entityId}`;
  if (key.includes("plant")) return `/assets/plants/${entityId}`;
  if (key.includes("employee")) return `/workforce/employees/${entityId}`;
  if (key.includes("supplier")) return `/procurement/suppliers/${entityId}`;
  if (key.includes("permit")) return `/safety/permits/${entityId}`;
  if (key.includes("incident")) return `/safety/incidents/${entityId}`;
  if (key.includes("hazard")) return `/safety/hazards/${entityId}`;
  if (key.includes("requisition")) return `/procurement/requisitions/${entityId}`;
  if (key.includes("purchaseorder")) return `/procurement/purchase-orders/${entityId}`;
  return null;
}

export function NotificationBell() {
  const queryClient = useQueryClient();
  const router = useRouter();

  const unreadQuery = useQuery({
    queryKey: ["notifications", "unread"],
    queryFn: async () => {
      const payload = await apiGet<{ data: { unread: number } }>("/notifications/unread-count");
      return payload.data.unread;
    },
    refetchInterval: 60_000,
  });

  const listQuery = useQuery({
    queryKey: ["notifications", "preview"],
    queryFn: () => apiList<NotificationRecord>("/notifications", { limit: 8 }),
    staleTime: 30_000,
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] === "notifications" });

  const openNotification = async (record: NotificationRecord) => {
    if (!record.readAt) {
      await apiPost(`/notifications/${record.id}/read`);
      await invalidate();
    }
    const href = entityPath(record.entityType, record.entityId);
    if (href) router.push(href);
  };

  const markAll = async () => {
    await apiPost("/notifications/read-all");
    await invalidate();
  };

  const unread = unreadQuery.data ?? 0;

  return (
    <Menu
      className="w-80"
      trigger={
        <Button variant="ghost" size="icon" aria-label="Notifications" className="relative">
          <Bell className="size-4" />
          {unread > 0 ? (
            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-semibold text-destructive-foreground">
              {unread > 99 ? "99+" : unread}
            </span>
          ) : null}
        </Button>
      }
    >
      <div className="flex items-center justify-between px-2.5 py-1.5">
        <MenuLabel>Notifications</MenuLabel>
        {unread > 0 ? (
          <button
            type="button"
            onClick={() => void markAll()}
            className="flex items-center gap-1 text-[10px] font-medium text-primary hover:underline"
          >
            <CheckCheck className="size-3" /> Mark all read
          </button>
        ) : null}
      </div>
      <MenuSeparator />
      {listQuery.data?.items.length ? (
        listQuery.data.items.map((notification) => {
          const href = entityPath(notification.entityType, notification.entityId);
          return (
            <MenuItem
              key={notification.id}
              className={cn("items-start py-2", !notification.readAt && "bg-primary/[0.04]")}
              onClick={() => void openNotification(notification)}
            >
              <span
                className={cn(
                  "mt-1.5 size-1.5 shrink-0 rounded-full",
                  notification.readAt ? "bg-transparent" : "bg-primary",
                )}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium">{notification.title}</span>
                <span className="line-clamp-2 block text-[11px] text-muted-foreground">
                  {notification.body}
                </span>
                <span className="mt-0.5 flex items-center justify-between text-[10px] text-muted-foreground/80">
                  <span>{fromNow(notification.createdAt)}</span>
                  {href ? <span className="font-medium text-primary">Open record</span> : null}
                </span>
              </span>
            </MenuItem>
          );
        })
      ) : (
        <p className="px-3 py-5 text-center text-xs text-muted-foreground">You are all caught up.</p>
      )}
      <MenuSeparator />
      <button
        type="button"
        onClick={() => router.push("/notifications")}
        className="block w-full rounded-md px-2.5 py-1.5 text-center text-[11px] font-medium text-primary hover:bg-accent"
      >
        View all notifications
      </button>
    </Menu>
  );
}
