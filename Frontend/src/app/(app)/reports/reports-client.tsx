"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, FileBarChart } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiGet } from "@/lib/api";
import type { Row } from "@/lib/types";
import { useAuth } from "@/providers/auth-provider";
import { usePlant } from "@/providers/plant-provider";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/field";
import { Skeleton, ErrorState, EmptyState } from "@/components/ui/feedback";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { formatDate, formatNumber } from "@/lib/format";
import { asArray, text } from "@/lib/rows";
import { labelFor } from "@/config/enums";
import { useLookupOptions } from "@/features/lookups";
import { cn } from "@/lib/cn";

type ReportKey = "generation" | "outages" | "maintenance" | "inventory" | "safety" | "attendance";

const TABS: { key: ReportKey; label: string }[] = [
  { key: "generation", label: "Generation" },
  { key: "outages", label: "Outages" },
  { key: "maintenance", label: "Maintenance" },
  { key: "inventory", label: "Inventory" },
  { key: "safety", label: "Safety" },
  { key: "attendance", label: "Attendance" },
];

const COLORS = ["#10b981", "#f59e0b", "#ef4444", "#0ea5e9", "#8b5cf6", "#14b8a6", "#94a3b8"];

function isoDaysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().slice(0, 10);
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function toCsv(rows: Row[], columns: { key: string; label: string }[]): string {
  const header = columns.map((column) => column.label).join(",");
  const body = rows.map((row) =>
    columns
      .map((column) => {
        const value = column.key.split(".").reduce<unknown>((acc, key) => (acc as Row)?.[key], row);
        return `"${String(value ?? "").replace(/"/g, '""')}"`;
      })
      .join(","),
  );
  return [header, ...body].join("\n");
}

function downloadCsv(name: string, content: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

function Totals({ totals }: { totals: Record<string, unknown> }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {Object.entries(totals ?? {}).map(([key, value]) => (
        <Card key={key}>
          <CardContent className="p-4">
            <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              {labelFor(key)}
            </p>
            <p className="mt-1 text-xl font-semibold">
              {typeof value === "number" ? formatNumber(value, 2) : String(value ?? "—")}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function GroupBars({ data, title }: { data: Record<string, number>; title: string }) {
  const rows = Object.entries(data ?? {}).map(([name, value]) => ({ name: labelFor(name), value }));
  if (rows.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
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
                {rows.map((entry, index) => (
                  <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export default function ReportsPage() {
  const { can } = useAuth();
  const { plantId, plant } = usePlant();
  const [tab, setTab] = React.useState<ReportKey>("generation");
  const [from, setFrom] = React.useState(isoDaysAgo(30));
  const [to, setTo] = React.useState(today());
  const [lowStockLimit, setLowStockLimit] = React.useState(20);
  const [unitId, setUnitId] = React.useState("");
  const units = useLookupOptions("units", plantId);

  const query = useQuery({
    queryKey: ["reports", tab, { plantId, from, to, lowStockLimit, unitId }],
    queryFn: async () => {
      const params: Record<string, string | number | undefined> = {
        plantId: plantId ?? undefined,
        ...(tab === "inventory" ? { lowStockLimit } : { from, to }),
        ...(tab === "generation" && unitId ? { unitId } : {}),
      };
      const payload = await apiGet<{ data: Row }>(`/reports/${tab}`, params);
      return payload.data;
    },
    enabled: can("report:read"),
  });

  const data = query.data;

  const exportCurrent = () => {
    if (!data) return;
    if (tab === "generation") {
      const rows = asArray<Row>(data.byUnit);
      downloadCsv(
        "generation-report.csv",
        toCsv(rows, [
          { key: "unit", label: "Unit" },
          { key: "grossMwh", label: "Gross MWh" },
          { key: "netMwh", label: "Net MWh" },
        ]),
      );
      return;
    }
    if (tab === "inventory") {
      const rows = asArray<Row>(data.lowStock);
      downloadCsv(
        "inventory-low-stock.csv",
        toCsv(rows, [
          { key: "code", label: "Code" },
          { key: "name", label: "Item" },
          { key: "totalQuantity", label: "On hand" },
          { key: "reorderLevel", label: "Reorder level" },
        ]),
      );
      return;
    }
    const grouped = Object.entries(data)
      .filter(([, value]) => value && typeof value === "object" && !Array.isArray(value))
      .map(([group, value]) => ({
        group,
        ...Object.fromEntries(Object.entries(value as Record<string, number>).map(([k, v]) => [k, v])),
      }));
    downloadCsv(`${tab}-report.csv`, JSON.stringify(grouped.length ? grouped : data, null, 2));
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports"
        description={`Computed operational reporting${plant ? ` for ${plant.name}` : " across the plants in scope"}.`}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={exportCurrent} disabled={!data}>
              <Download className="size-3.5" /> Export CSV
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-1">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={cn(
              "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
              tab === item.key
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 p-3 sm:flex-row sm:items-end">
          {tab !== "inventory" ? (
            <>
              <div className="space-y-1">
                <Label htmlFor="report-from">From</Label>
                <Input id="report-from" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="report-to">To</Label>
                <Input id="report-to" type="date" value={to} onChange={(event) => setTo(event.target.value)} />
              </div>
            </>
          ) : (
            <div className="space-y-1">
              <Label htmlFor="report-low-stock">Low stock limit</Label>
              <Input
                id="report-low-stock"
                type="number"
                min={1}
                max={100}
                value={lowStockLimit}
                onChange={(event) => setLowStockLimit(Number(event.target.value) || 20)}
                className="w-32"
              />
            </div>
          )}
          {tab === "generation" ? (
            <div className="space-y-1">
              <Label htmlFor="report-unit">Unit</Label>
              <Select
                id="report-unit"
                value={unitId}
                onChange={(event) => setUnitId(event.target.value)}
                className="w-64"
              >
                <option value="">All units</option>
                {units.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}
          <div className="text-[11px] text-muted-foreground sm:ml-auto">
            <span className="flex items-center gap-1">
              <FileBarChart className="size-3.5" /> Defaults to the last 30 days
            </span>
          </div>
        </CardContent>
      </Card>

      {!can("report:read") ? (
        <Card>
          <EmptyState title="Reports unavailable" description="Your role does not include report:read." />
        </Card>
      ) : null}

      {query.isLoading ? <Skeleton className="h-72 w-full" /> : null}
      {query.error ? <ErrorState onRetry={() => void query.refetch()} /> : null}

      {data ? (
        <>
          {data.totals ? <Totals totals={data.totals as Record<string, unknown>} /> : null}

          {tab === "generation" ? (
            <Card>
              <CardHeader>
                <CardTitle>Generation by unit</CardTitle>
                <CardDescription>
                  {formatDate(data.from)} → {formatDate(data.to)}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <THead>
                    <TR className="hover:bg-transparent">
                      <TH>Unit</TH>
                      <TH className="text-right">Gross MWh</TH>
                      <TH className="text-right">Net MWh</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {asArray<Row>(data.byUnit).map((row) => (
                      <TR key={row.unitId}>
                        <TD>{text(row, "unit")}</TD>
                        <TD className="text-right">{formatNumber(row.grossMwh, 3)}</TD>
                        <TD className="text-right font-medium">{formatNumber(row.netMwh, 3)}</TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
                {asArray<Row>(data.byUnit).length === 0 ? (
                  <EmptyState title="No generation records in range" />
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          {tab === "outages" ? (
            <div className="grid gap-4 lg:grid-cols-2">
              <GroupBars data={data.byType as Record<string, number>} title="Outages by type" />
              <GroupBars data={data.byStatus as Record<string, number>} title="Outages by status" />
            </div>
          ) : null}

          {tab === "maintenance" ? (
            <div className="grid gap-4 lg:grid-cols-2">
              <GroupBars data={data.byStatus as Record<string, number>} title="Work orders by status" />
              <GroupBars data={data.byPriority as Record<string, number>} title="Work orders by priority" />
            </div>
          ) : null}

          {tab === "inventory" ? (
            <Card>
              <CardHeader>
                <CardTitle>Low stock items</CardTitle>
                <CardDescription>Items at or below their reorder level.</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <THead>
                    <TR className="hover:bg-transparent">
                      <TH>Code</TH>
                      <TH>Item</TH>
                      <TH className="text-right">On hand</TH>
                      <TH className="text-right">Reorder level</TH>
                      <TH>Unit</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {asArray<Row>(data.lowStock).map((row) => (
                      <TR key={row.id}>
                        <TD className="font-mono text-xs">{text(row, "code")}</TD>
                        <TD>{text(row, "name")}</TD>
                        <TD className="text-right font-medium text-amber-600">{formatNumber(row.totalQuantity, 2)}</TD>
                        <TD className="text-right">{formatNumber(row.reorderLevel, 2)}</TD>
                        <TD>{text(row, "unit")}</TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
                {asArray<Row>(data.lowStock).length === 0 ? <EmptyState title="No low stock items" /> : null}
              </CardContent>
            </Card>
          ) : null}

          {tab === "safety" ? (
            <div className="grid gap-4 lg:grid-cols-2">
              <GroupBars data={data.bySeverity as Record<string, number>} title="Incidents by severity" />
              <GroupBars data={data.byType as Record<string, number>} title="Incidents by type" />
            </div>
          ) : null}

          {tab === "attendance" ? (
            <GroupBars data={data.byStatus as Record<string, number>} title="Attendance by status" />
          ) : null}
        </>
      ) : null}
    </div>
  );
}
