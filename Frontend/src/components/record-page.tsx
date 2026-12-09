"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Pencil } from "lucide-react";
import { toast } from "sonner";
import { ApiError, apiGet, apiPatch } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import type { Row } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { ErrorState, Skeleton } from "@/components/ui/feedback";
import { StatusBadge } from "@/components/status-badge";
import { ActionBar } from "@/components/record-actions";
import { DynamicForm } from "@/components/forms/dynamic-form";
import { cn } from "@/lib/cn";
import type { DetailConfig, FieldDef } from "@/features/types";

function formDefaults(fields: FieldDef[], record: Row): Row {
  const values: Row = {};
  for (const field of fields) {
    const raw = record[field.name];
    if (field.type === "json") {
      values[field.name] = raw ? JSON.stringify(raw, null, 2) : "";
    } else if (field.type === "datetime" && raw) {
      const date = new Date(String(raw));
      values[field.name] = Number.isNaN(date.getTime())
        ? ""
        : new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
    } else if (field.type === "date" && raw) {
      values[field.name] = String(raw).slice(0, 10);
    } else if (field.type === "checkbox") {
      values[field.name] = Boolean(raw);
    } else {
      values[field.name] = raw ?? "";
    }
  }
  return values;
}

export function RecordPage({ config, recordId }: { config: DetailConfig; recordId: string }) {
  const { can } = useAuth();
  const queryClient = useQueryClient();
  const [editOpen, setEditOpen] = React.useState(false);

  const query = useQuery({
    queryKey: [config.id, "detail", recordId],
    queryFn: async () => {
      const payload = await apiGet<{ data: Row }>(`${config.endpoint}/${recordId}`);
      return payload.data;
    },
  });

  const record = query.data;

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: [config.id] });
    void queryClient.invalidateQueries({ queryKey: ["me"] });
  };

  if (query.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (query.error || !record) {
    return (
      <ErrorState
        title="Record not found"
        message={query.error instanceof Error ? query.error.message : "This record is unavailable."}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const canEdit = Boolean(config.editFields?.length && can(config.editPermission ?? config.permission));
  const CustomComponent = config.render;

  const saveEdit = async (values: Row) => {
    try {
      await apiPatch(`${config.endpoint}/${recordId}`, values);
      toast.success("Changes saved");
      setEditOpen(false);
      refresh();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not save changes.");
      throw error;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <Link
            href={config.backHref}
            className="mb-1 inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3" /> {config.backLabel ?? "Back"}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{config.title(record)}</h1>
            {config.badge ? <StatusBadge value={config.badge(record)} /> : null}
          </div>
          {config.subtitle ? (
            <p className="mt-0.5 text-xs text-muted-foreground">{config.subtitle(record)}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canEdit ? (
            <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="size-3.5" /> Edit
            </Button>
          ) : null}
          {config.actions ? <ActionBar actions={config.actions} row={record} /> : null}
        </div>
      </div>

      {config.sections.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {config.sections.map((section) => (
            <Card key={section.title} className={section.fields.length > 8 ? "lg:col-span-2" : undefined}>
              <CardHeader>
                <CardTitle>{section.title}</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {section.fields.map((field) => (
                  <div key={field.label} className={cn("min-w-0", field.span === 2 && "sm:col-span-2")}>
                    <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                      {field.label}
                    </p>
                    <div className="mt-0.5 break-words text-sm">{field.value(record) ?? "—"}</div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}

      {CustomComponent ? <CustomComponent record={record} refresh={refresh} /> : null}

      {config.editFields ? (
        <Dialog open={editOpen} onClose={() => setEditOpen(false)} title="Edit record" size="lg">
          {editOpen ? (
            <DynamicForm
              fields={config.editFields}
              defaultValues={formDefaults(config.editFields, record)}
              submitLabel="Save changes"
              onCancel={() => setEditOpen(false)}
              onSubmit={saveEdit}
            />
          ) : null}
        </Dialog>
      ) : null}
    </div>
  );
}
