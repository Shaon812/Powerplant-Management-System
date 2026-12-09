"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { apiList, apiPost } from "@/lib/api";
import type { NotificationRecord } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { Pagination } from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { fromNow } from "@/lib/format";
import { cn } from "@/lib/cn";
import { entityPath } from "@/components/layout/notification-bell";

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = React.useState(1);
  const [limit, setLimit] = React.useState(20);
  const [unreadOnly, setUnreadOnly] = React.useState("");

  const query = useQuery({
    queryKey: ["notifications", "page", { page, limit, unreadOnly }],
    queryFn: () =>
      apiList<NotificationRecord>("/notifications", {
        page,
        limit,
        ...(unreadOnly ? { unreadOnly } : {}),
      }),
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ predicate: (item) => item.queryKey[0] === "notifications" });

  const markRead = async (record: NotificationRecord) => {
    if (record.readAt) return;
    await apiPost(`/notifications/${record.id}/read`);
    await invalidate();
  };

  const markAll = async () => {
    await apiPost("/notifications/read-all");
    toast.success("All notifications marked read");
    await invalidate();
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Notifications"
        description="Compliance alerts, approvals and workflow updates for your account."
        actions={
          <Button variant="outline" size="sm" onClick={() => void markAll()}>
            <CheckCheck className="size-3.5" /> Mark all read
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex items-center gap-2 border-b border-border p-3">
          <Select
            value={unreadOnly}
            onChange={(event) => {
              setUnreadOnly(event.target.value);
              setPage(1);
            }}
            className="w-44 text-xs"
          >
            <option value="">All notifications</option>
            <option value="true">Unread only</option>
          </Select>
          <span className="text-[11px] text-muted-foreground sm:ml-auto">
            {query.data?.meta?.total ?? 0} notifications
          </span>
        </div>

        {query.isLoading ? <Skeleton className="m-4 h-40" /> : null}
        {query.error ? <ErrorState onRetry={() => void query.refetch()} /> : null}
        {query.data?.items.length === 0 ? <EmptyState title="No notifications" /> : null}

        <div className="divide-y divide-border/70">
          {query.data?.items.map((notification) => {
            const href = entityPath(notification.entityType, notification.entityId);
            return (
              <div
                key={notification.id}
                className={cn("flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center", !notification.readAt && "bg-primary/[0.03]")}
              >
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-sm font-medium">
                    {!notification.readAt ? <span className="size-1.5 rounded-full bg-primary" /> : null}
                    {notification.title}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{notification.body}</p>
                  <p className="mt-1 flex items-center gap-2 text-[10px] text-muted-foreground">
                    <Badge tone="slate">{notification.type}</Badge>
                    {notification.channel} · {fromNow(notification.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {href ? (
                    <Link href={href}>
                      <Button variant="outline" size="sm" onClick={() => void markRead(notification)}>
                        Open
                      </Button>
                    </Link>
                  ) : null}
                  {!notification.readAt ? (
                    <Button variant="ghost" size="sm" onClick={() => void markRead(notification)}>
                      Mark read
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        <Pagination
          meta={query.data?.meta}
          page={page}
          limit={limit}
          busy={query.isFetching}
          onPageChange={setPage}
          onLimitChange={(value) => {
            setLimit(value);
            setPage(1);
          }}
        />
      </Card>
    </div>
  );
}
