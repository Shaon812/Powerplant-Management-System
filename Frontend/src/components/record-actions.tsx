"use client";

import * as React from "react";
import { MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError, apiDelete, apiPatch, apiPost, apiPut } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Menu, MenuItem } from "@/components/ui/menu";
import { DynamicForm } from "@/components/forms/dynamic-form";
import { asText, pick } from "@/lib/rows";
import type { ActionDef } from "@/features/types";
import type { Row } from "@/lib/types";

export function actionTarget(action: ActionDef, row: Row): string {
  return typeof action.path === "function" ? action.path(row) : action.path;
}

export function actionBody(action: ActionDef, row: Row, values?: Row): Row | undefined {
  const base = typeof action.body === "function" ? action.body(row) : action.body;
  const merged = { ...(base ?? {}), ...(values ?? {}) };
  return Object.keys(merged).length > 0 ? merged : undefined;
}

export async function executeAction(action: ActionDef, row: Row, values?: Row): Promise<void> {
  const path = actionTarget(action, row);
  const body = actionBody(action, row, values);
  const method = action.method ?? "POST";

  if (method === "DELETE") {
    await apiDelete(path);
  } else if (method === "PATCH") {
    await apiPatch(path, body);
  } else if (method === "PUT") {
    await apiPut(path, body);
  } else {
    await apiPost(path, body);
  }
}

export function summarizeRow(row: Row): string {
  return asText(pick(row, "code") ?? pick(row, "title") ?? pick(row, "name") ?? pick(row, "id"));
}

function useActionController(row: Row) {
  const { can } = useAuth();
  const queryClient = useQueryClient();
  const [pending, setPending] = React.useState<ActionDef | null>(null);
  const [mode, setMode] = React.useState<"confirm" | "prompt" | null>(null);
  const [busy, setBusy] = React.useState(false);

  const allowed = React.useCallback(
    (action: ActionDef) => {
      if (action.permission && !can(action.permission)) return false;
      if (action.when && !action.when(row)) return false;
      return true;
    },
    [can, row],
  );

  const run = React.useCallback(
    async (action: ActionDef, values?: Row) => {
      setBusy(true);
      try {
        await executeAction(action, row, values);
        toast.success(action.successMessage ?? `${action.label} completed`);
        setMode(null);
        setPending(null);
        await queryClient.invalidateQueries();
      } catch (error) {
        toast.error(
          error instanceof ApiError ? error.message : "The action could not be completed.",
        );
      } finally {
        setBusy(false);
      }
    },
    [row, queryClient],
  );

  const trigger = React.useCallback(
    (action: ActionDef) => {
      if (action.bodyFields && action.bodyFields.length > 0) {
        setPending(action);
        setMode("prompt");
      } else if (action.confirm) {
        setPending(action);
        setMode("confirm");
      } else {
        void run(action);
      }
    },
    [run],
  );

  const dialogs = (
    <>
      <Dialog
        open={mode === "confirm"}
        onClose={() => {
          setMode(null);
          setPending(null);
        }}
        title={pending?.label ?? "Confirm action"}
        description={summarizeRow(row)}
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setMode(null);
                setPending(null);
              }}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button
              variant={pending?.variant === "destructive" ? "destructive" : "default"}
              size="sm"
              loading={busy}
              onClick={() => pending && void run(pending)}
            >
              {pending?.label ?? "Confirm"}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">
          {pending?.confirm ?? "Do you want to continue?"}
        </p>
      </Dialog>

      <Dialog
        open={mode === "prompt"}
        onClose={() => {
          setMode(null);
          setPending(null);
        }}
        title={pending?.label ?? "Complete action"}
        description={summarizeRow(row)}
      >
        {pending?.bodyFields ? (
          <DynamicForm
            fields={pending.bodyFields}
            defaultValues={
              typeof pending.bodyDefaults === "function"
                ? pending.bodyDefaults(row)
                : pending.bodyDefaults
            }
            submitLabel={pending.label}
            onCancel={() => {
              setMode(null);
              setPending(null);
            }}
            onSubmit={async (values) => {
              if (pending) await run(pending, values);
            }}
          />
        ) : null}
      </Dialog>
    </>
  );

  return { allowed, trigger, dialogs, busy };
}

export function RowActions({ actions, row }: { actions: ActionDef[]; row: Row }) {
  const controller = useActionController(row);
  const visible = actions.filter(controller.allowed);

  if (visible.length === 0) return null;

  return (
    <div onClick={(event) => event.stopPropagation()} className="flex justify-end">
      <Menu
        trigger={
          <Button variant="ghost" size="icon-sm" aria-label="Row actions">
            <MoreHorizontal className="size-4" />
          </Button>
        }
      >
        {visible.map((action) => (
          <MenuItem
            key={action.label}
            destructive={action.variant === "destructive"}
            onClick={() => controller.trigger(action)}
          >
            {action.icon ? <action.icon className="size-3.5" /> : null}
            {action.label}
          </MenuItem>
        ))}
      </Menu>
      {controller.dialogs}
    </div>
  );
}

export function ActionBar({
  actions,
  row,
  size = "sm",
}: {
  actions: ActionDef[];
  row: Row;
  size?: "sm" | "default";
}) {
  const controller = useActionController(row);
  const visible = actions.filter(controller.allowed);
  if (visible.length === 0) return null;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {visible.map((action) => (
          <Button
            key={action.label}
            variant={action.variant ?? "outline"}
            size={size}
            onClick={() => controller.trigger(action)}
            disabled={controller.busy}
          >
            {action.icon ? <action.icon className="size-3.5" /> : null}
            {action.label}
          </Button>
        ))}
      </div>
      {controller.dialogs}
    </>
  );
}
