"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  ClipboardList,
  Factory,
  Gauge,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Wrench,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiGet, apiList } from "@/lib/api";
import type { Row } from "@/lib/types";
import { useAuth } from "@/providers/auth-provider";
import { usePlant } from "@/providers/plant-provider";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Skeleton } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { formatCompact, formatNumber } from "@/lib/format";
import { labelFor, toneFor, type Tone } from "@/config/enums";

interface Overview {
  generatedAt: string;
  plants: { total: number; active: number };
  units: { total: number; byStatus: Record<string, number> };
  equipment: { total: number; critical: number; byStatus: Record<string, number> };
  workOrders: { open: number; overdue: number };
  generation: { last24hMwh: number; last7dMwh: number };
  outages: { active: number };
  safety: { openIncidents: number; openHazards: number; expiringPermits: number };
  inventory: { lowStockItems: number };
}

const TONE_COLORS: Record<Tone, string> = {
  green: "#10b981",
  amber: "#f59e0b",
  red: "#ef4444",
  blue: "#0ea5e9",
  slate: "#94a3b8",
  violet: "#8b5cf6",
};

function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  href,
  tone = "primary",
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  href?: string;
  tone?: "primary" | "amber" | "red" | "blue" | "slate";
}) {
  const toneClass = {
    primary: "bg-primary/10 text-primary",
    amber: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
    red: "bg-red-500/12 text-red-600 dark:text-red-400",
    blue: "bg-sky-500/12 text-sky-600 dark:text-sky-400",
    slate: "bg-slate-500/12 text-slate-600 dark:text-slate-300",
  }[tone];

  const content = (
    <Card className="h-full transition-shadow hover:shadow-md">
      <CardContent className="flex items-start justify-between gap-3 p-4">
        <div className="space-y-1">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="text-2xl font-semibold leading-none tracking-tight">{value}</p>
          {hint ? <p className="text-[11px] text-muted-foreground">{hint}</p> : null}
        </div>
        <div className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${toneClass}`}>
          <Icon className="size-4" />
        </div>
      </CardContent>
    </Card>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}

export default function DashboardPage() {
  const { user, can } = useAuth();
  const { plantId, plant, canSeeAllPlants } = usePlant();

  const overviewQuery = useQuery({
    queryKey: ["dashboard", plantId],
    queryFn: async () => {
      const payload = await apiGet<{ data: Overview }>("/dashboard/overview", { plantId });
      return payload.data;
    },
  });

  const workOrdersQuery = useQuery({
    queryKey: ["work-orders", "recent", plantId],
    queryFn: () => apiList<Row>("/work-orders", { limit: 5, plantId }),
    enabled: can("work_order:read"),
  });

  const alertsQuery = useQuery({
    queryKey: ["notifications", "preview"],
    queryFn: () => apiList<Row>("/notifications", { limit: 5 }),
  });

  const data = overviewQuery.data;

  const unitData = React.useMemo(
    () =>
      Object.entries(data?.units.byStatus ?? {}).map(([status, count]) => ({
        name: labelFor(status),
        value: count,
        color: TONE_COLORS[toneFor(status)],
      })),
    [data],
  );

  const equipmentData = React.useMemo(
    () =>
      Object.entries(data?.equipment.byStatus ?? {}).map(([status, count]) => ({
        name: labelFor(status),
        value: count,
        color: TONE_COLORS[toneFor(status)],
      })),
    [data],
  );

  const runningUnits = data?.units.byStatus?.RUNNING ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Good ${new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}, ${user?.firstName ?? "operator"}`}
        description={
          canSeeAllPlants && !plant
            ? "Portfolio overview across every plant you administer."
            : `Operational snapshot for ${plant?.name ?? "your assigned plant"}.`
        }
        actions={
          <div className="flex items-center gap-2">
            <span className="hidden text-[11px] text-muted-foreground sm:block">
              Updated {data ? new Date(data.generatedAt).toLocaleTimeString() : "—"}
            </span>
            <Button variant="outline" size="sm" onClick={() => void overviewQuery.refetch()}>
              <Sparkles className="size-3.5" /> Refresh
            </Button>
          </div>
        }
      />

      {overviewQuery.isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-24" />
          ))}
        </div>
      ) : null}

      {data ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Plants"
            value={`${data.plants.active}/${data.plants.total}`}
            hint="Active / total"
            icon={Factory}
            href={can("plant:read") ? "/assets/plants" : undefined}
          />
          <KpiCard
            label="Units running"
            value={`${runningUnits}/${data.units.total}`}
            hint="Current unit status"
            icon={Gauge}
            href="/assets/units"
            tone="blue"
          />
          <KpiCard
            label="Open work orders"
            value={data.workOrders.open}
            hint={`${data.workOrders.overdue} overdue`}
            icon={Wrench}
            href="/maintenance/work-orders"
            tone={data.workOrders.overdue > 0 ? "amber" : "primary"}
          />
          <KpiCard
            label="Equipment"
            value={data.equipment.total}
            hint={`${data.equipment.critical} critical assets`}
            icon={Boxes}
            href="/assets/equipment"
            tone={data.equipment.critical > 0 ? "amber" : "slate"}
          />
          <KpiCard
            label="Generation · 24h"
            value={`${formatCompact(data.generation.last24hMwh)} MWh`}
            hint={`${formatCompact(data.generation.last7dMwh)} MWh last 7 days`}
            icon={TrendingUp}
            href="/operations/generation"
            tone="primary"
          />
          <KpiCard
            label="Active outages"
            value={data.outages.active}
            hint="Open or ongoing"
            icon={AlertTriangle}
            href="/operations/outages"
            tone={data.outages.active > 0 ? "red" : "slate"}
          />
          <KpiCard
            label="Safety exposure"
            value={data.safety.openIncidents + data.safety.openHazards}
            hint={`${data.safety.openIncidents} incidents · ${data.safety.openHazards} hazards`}
            icon={ShieldAlert}
            href="/safety/incidents"
            tone={data.safety.openIncidents > 0 ? "red" : "amber"}
          />
          <KpiCard
            label="Low stock items"
            value={data.inventory.lowStockItems}
            hint="Below reorder level"
            icon={ClipboardList}
            href="/inventory/stock"
            tone={data.inventory.lowStockItems > 0 ? "amber" : "slate"}
          />
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Unit status distribution</CardTitle>
              <CardDescription>Across {data?.units.total ?? 0} generating units in scope</CardDescription>
            </div>
            <Link href="/assets/units" className="text-[11px] font-medium text-primary hover:underline">
              View units
            </Link>
          </CardHeader>
          <CardContent>
            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={unitData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      fontSize: 12,
                      borderRadius: 8,
                      border: "1px solid var(--border)",
                      background: "var(--card)",
                      color: "var(--foreground)",
                    }}
                  />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {unitData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Equipment condition</CardTitle>
            <CardDescription>Current lifecycle status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[190px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={equipmentData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={75} paddingAngle={2}>
                    {equipmentData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      fontSize: 12,
                      borderRadius: 8,
                      border: "1px solid var(--border)",
                      background: "var(--card)",
                      color: "var(--foreground)",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {equipmentData.map((entry) => (
                <div key={entry.name} className="flex items-center gap-1.5 text-[11px]">
                  <span className="size-2 rounded-full" style={{ backgroundColor: entry.color }} />
                  <span className="truncate text-muted-foreground">{entry.name}</span>
                  <span className="ml-auto font-medium">{entry.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Recently reported work orders</CardTitle>
              <CardDescription>Newest maintenance activity in scope</CardDescription>
            </div>
            <Link href="/maintenance/work-orders" className="text-[11px] font-medium text-primary hover:underline">
              All work orders
            </Link>
          </CardHeader>
          <CardContent className="space-y-1">
            {workOrdersQuery.isLoading ? <Skeleton className="h-24" /> : null}
            {workOrdersQuery.data?.items.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">No work orders yet.</p>
            ) : null}
            {workOrdersQuery.data?.items.map((order) => (
              <Link
                key={order.id}
                href={`/maintenance/work-orders/${order.id}`}
                className="flex items-center gap-3 rounded-lg border border-transparent px-2 py-2 transition-colors hover:border-border hover:bg-muted/40"
              >
                <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-[10px] font-semibold text-muted-foreground">
                  {String(order.priority ?? "").slice(0, 1) || "W"}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">
                    <span className="font-mono text-[10px] text-muted-foreground">{order.code}</span>{" "}
                    {order.title}
                  </p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    {order.equipment?.name ?? order.unit?.name ?? order.plant?.name ?? "Plant-wide"}
                  </p>
                </div>
                <StatusBadge value={order.status} />
                <ArrowUpRight className="size-3.5 text-muted-foreground" />
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Alerts & compliance</CardTitle>
              <CardDescription>Your latest notifications</CardDescription>
            </div>
            <Link href="/notifications" className="text-[11px] font-medium text-primary hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {alertsQuery.data?.items.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">No open alerts.</p>
            ) : null}
            {alertsQuery.data?.items.map((notification) => (
              <div key={notification.id} className="rounded-md border border-border/70 px-2.5 py-2">
                <p className="truncate text-[11px] font-medium">{notification.title}</p>
                <p className="line-clamp-2 text-[10px] text-muted-foreground">{notification.body}</p>
              </div>
            ))}
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3 text-center">
              <div>
                <p className="text-lg font-semibold">{formatNumber(data?.safety.expiringPermits ?? 0, 0)}</p>
                <p className="text-[10px] text-muted-foreground">permits expiring</p>
              </div>
              <div>
                <p className="text-lg font-semibold">{formatNumber(data?.equipment.critical ?? 0, 0)}</p>
                <p className="text-[10px] text-muted-foreground">critical assets</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
