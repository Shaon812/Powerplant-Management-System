"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Lock, Search, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { ApiError, apiGet, apiPut } from "@/lib/api";
import type { Row } from "@/lib/types";
import { useAuth } from "@/providers/auth-provider";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Checkbox } from "@/components/ui/field";
import { Dialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { ErrorState, Skeleton } from "@/components/ui/feedback";
import { cn } from "@/lib/cn";

export default function RolesPage() {
  const { can } = useAuth();
  const queryClient = useQueryClient();
  const [activeRole, setActiveRole] = React.useState<Row | null>(null);
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [search, setSearch] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const rolesQuery = useQuery({
    queryKey: ["rbac-roles"],
    queryFn: async () => {
      const payload = await apiGet<{ data: Row[] }>("/rbac/roles");
      return payload.data;
    },
  });

  const permissionsQuery = useQuery({
    queryKey: ["rbac-permissions"],
    queryFn: async () => {
      const payload = await apiGet<{ data: Row[] }>("/rbac/permissions");
      return payload.data;
    },
  });

  const grouped = React.useMemo(() => {
    const term = search.trim().toLowerCase();
    const map = new Map<string, Row[]>();
    for (const permission of permissionsQuery.data ?? []) {
      if (term && !`${permission.key} ${permission.description ?? ""}`.toLowerCase().includes(term)) continue;
      const resource = String(permission.resource ?? "other");
      const list = map.get(resource) ?? [];
      list.push(permission);
      map.set(resource, list);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [permissionsQuery.data, search]);

  const openRole = (role: Row) => {
    setActiveRole(role);
    setSearch("");
    const current = new Set<string>((role.permissions as Row[]).map((permission) => permission.key));
    setSelected(current);
  };

  const toggle = (key: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleResource = (items: Row[], checked: boolean) => {
    setSelected((current) => {
      const next = new Set(current);
      for (const permission of items) {
        if (checked) next.add(permission.key);
        else next.delete(permission.key);
      }
      return next;
    });
  };

  const save = async () => {
    if (!activeRole) return;
    setSaving(true);
    try {
      await apiPut(`/rbac/roles/${activeRole.id}/permissions`, { permissionKeys: [...selected] });
      toast.success(`Permissions updated for ${activeRole.code}`);
      setActiveRole(null);
      await queryClient.invalidateQueries({ queryKey: ["rbac-roles"] });
      await queryClient.invalidateQueries({ queryKey: ["me"] });
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not update permissions");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Roles & permissions"
        description="Role bundles are global. Super administrators always retain every permission."
      />

      {rolesQuery.isLoading ? <Skeleton className="h-64 w-full" /> : null}
      {rolesQuery.error ? <ErrorState onRetry={() => void rolesQuery.refetch()} /> : null}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {(rolesQuery.data ?? []).map((role) => {
          const editable = can("role:update") && role.code !== "SUPER_ADMIN";
          return (
            <Card key={role.id}>
              <CardHeader className="flex-row items-start justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-1.5">
                    {role.code === "SUPER_ADMIN" ? <ShieldCheck className="size-4 text-primary" /> : <KeyRound className="size-4 text-muted-foreground" />}
                    {role.name}
                  </CardTitle>
                  <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">{role.code}</p>
                </div>
                <Badge tone={role.code === "SUPER_ADMIN" ? "violet" : "slate"}>
                  {role.code === "SUPER_ADMIN" ? "All permissions" : `${(role.permissions as Row[]).length} perms`}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="line-clamp-2 min-h-8 text-[11px] text-muted-foreground">{role.description}</p>
                <div className="flex items-center justify-between border-t border-border pt-2 text-[11px] text-muted-foreground">
                  <span>{role.userCount ?? 0} users</span>
                  {role.isSystem ? (
                    <span className="flex items-center gap-1">
                      <Lock className="size-3" /> System role
                    </span>
                  ) : null}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  disabled={!editable}
                  onClick={() => openRole(role)}
                >
                  {role.code === "SUPER_ADMIN" ? "Always fully privileged" : "Edit permissions"}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog
        open={Boolean(activeRole)}
        onClose={() => setActiveRole(null)}
        title={`Permissions · ${activeRole?.name ?? ""}`}
        description="Changes are audited and affect every user holding this role."
        size="xl"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setActiveRole(null)} disabled={saving}>
              Cancel
            </Button>
            <Button size="sm" onClick={() => void save()} loading={saving}>
              Save permissions ({selected.size})
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Filter permissions…"
              className="pl-8"
            />
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {grouped.map(([resource, items]) => {
              const allChecked = items.every((permission) => selected.has(permission.key));
              return (
                <div key={resource} className="rounded-lg border border-border p-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {resource}
                    </p>
                    <label className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      <Checkbox checked={allChecked} onChange={(event) => toggleResource(items, event.target.checked)} />
                      all
                    </label>
                  </div>
                  <div className="space-y-1.5">
                    {items.map((permission) => (
                      <label
                        key={permission.key}
                        className={cn(
                          "flex cursor-pointer items-start gap-2 rounded-md px-1.5 py-1 text-xs transition-colors hover:bg-muted/50",
                          selected.has(permission.key) && "bg-primary/[0.05]",
                        )}
                      >
                        <Checkbox
                          checked={selected.has(permission.key)}
                          onChange={() => toggle(permission.key)}
                        />
                        <span className="min-w-0">
                          <span className="block font-medium">{permission.action}</span>
                          <span className="block text-[10px] text-muted-foreground">
                            {permission.description}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Dialog>
    </div>
  );
}
