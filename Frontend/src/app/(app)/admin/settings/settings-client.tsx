"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ApiError, apiDelete, apiGet, apiPut } from "@/lib/api";
import type { Row } from "@/lib/types";
import { useAuth } from "@/providers/auth-provider";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/field";
import { Dialog } from "@/components/ui/dialog";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { formatDate } from "@/lib/format";
import { text } from "@/lib/rows";

export default function SettingsPage() {
  const { can } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Row | null>(null);
  const [key, setKey] = React.useState("");
  const [value, setValue] = React.useState("{}");
  const [description, setDescription] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const query = useQuery({
    queryKey: ["settings", search],
    queryFn: async () => {
      const payload = await apiGet<{ data: Row[] }>("/settings", search ? { search } : undefined);
      return payload.data;
    },
  });

  const openNew = () => {
    setEditing(null);
    setKey("");
    setValue("{}");
    setDescription("");
    setOpen(true);
  };

  const openEdit = (row: Row) => {
    setEditing(row);
    setKey(row.key);
    setValue(JSON.stringify(row.value ?? {}, null, 2));
    setDescription(row.description ?? "");
    setOpen(true);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!key.trim()) return;

    let parsed: unknown;
    try {
      parsed = JSON.parse(value);
    } catch {
      toast.error("Value must be valid JSON");
      return;
    }

    setSaving(true);
    try {
      await apiPut(`/settings/${encodeURIComponent(key.trim())}`, {
        value: parsed,
        description: description.trim() || undefined,
      });
      toast.success(`Setting ${key.trim()} saved`);
      setOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["settings"] });
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not save the setting");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row: Row) => {
    if (!window.confirm(`Delete setting ${row.key}?`)) return;
    try {
      await apiDelete(`/settings/${encodeURIComponent(row.key)}`);
      toast.success("Setting deleted");
      await queryClient.invalidateQueries({ queryKey: ["settings"] });
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not delete the setting");
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="System settings"
        description="Key/value configuration shared by the whole platform."
        actions={
          can("settings:update") ? (
            <Button size="sm" onClick={openNew}>
              <Plus className="size-3.5" /> New setting
            </Button>
          ) : null
        }
      />

      <Card className="overflow-hidden">
        <div className="flex items-center gap-2 border-b border-border p-3">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search settings…"
              className="pl-8"
            />
          </div>
          <span className="text-[11px] text-muted-foreground sm:ml-auto">
            {query.data?.length ?? 0} settings
          </span>
        </div>

        {query.isLoading ? <Skeleton className="m-4 h-40" /> : null}
        {query.error ? <ErrorState onRetry={() => void query.refetch()} /> : null}
        {query.data && query.data.length === 0 ? <EmptyState title="No settings" /> : null}

        {query.data && query.data.length > 0 ? (
          <Table>
            <THead>
              <TR className="hover:bg-transparent">
                <TH>Key</TH>
                <TH>Value</TH>
                <TH>Description</TH>
                <TH>Updated</TH>
                <TH className="text-right"> </TH>
              </TR>
            </THead>
            <TBody>
              {query.data.map((row) => (
                <TR key={row.key}>
                  <TD className="font-mono text-xs">{row.key}</TD>
                  <TD>
                    <pre className="max-h-24 max-w-md overflow-auto rounded bg-muted/60 p-2 text-[10px] scrollbar-thin">
                      {JSON.stringify(row.value)}
                    </pre>
                  </TD>
                  <TD className="max-w-[240px] text-xs text-muted-foreground">{text(row, "description")}</TD>
                  <TD className="whitespace-nowrap text-xs">{formatDate(row.updatedAt, "dd MMM yyyy HH:mm")}</TD>
                  <TD className="text-right">
                    {can("settings:update") ? (
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon-sm" onClick={() => openEdit(row)} aria-label="Edit">
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => void remove(row)}
                          aria-label="Delete"
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    ) : null}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        ) : null}
      </Card>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Edit ${editing.key}` : "New setting"}
        description="The value is stored as JSON. Use an object for structured configuration."
      >
        <form onSubmit={save} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="setting-key">Key</Label>
            <Input
              id="setting-key"
              value={key}
              onChange={(event) => setKey(event.target.value)}
              disabled={Boolean(editing)}
              placeholder="dashboard.refresh_seconds"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="setting-value">Value (JSON)</Label>
            <Textarea
              id="setting-value"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              rows={6}
              className="font-mono text-xs"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="setting-description">Description</Label>
            <Input
              id="setting-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={saving}>
              Save
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
