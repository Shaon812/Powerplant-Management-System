"use client";

import * as React from "react";
import { Plus, RefreshCw, Search, SlidersHorizontal, X } from "lucide-react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError, apiGet, apiList, apiPost, type QueryValue } from "@/lib/api";
import type { Row, PaginationMeta } from "@/lib/types";
import { useAuth } from "@/providers/auth-provider";
import { usePlant } from "@/providers/plant-provider";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Select, Label } from "@/components/ui/field";
import { Dialog } from "@/components/ui/dialog";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { DataTable } from "@/components/data-table";
import { DynamicForm } from "@/components/forms/dynamic-form";
import type { ResourceConfig } from "@/features/types";
import { cn } from "@/lib/cn";

export function ResourcePage({ config }: { config: ResourceConfig }) {
  const { can } = useAuth();
  const { plantId } = usePlant();
  const queryClient = useQueryClient();

  const [page, setPage] = React.useState(1);
  const [limit, setLimit] = React.useState(config.defaultLimit ?? 20);
  const [search, setSearch] = React.useState("");
  const [filters, setFilters] = React.useState<Record<string, string>>({});
  const [createOpen, setCreateOpen] = React.useState(false);
  const [creating, setCreating] = React.useState(false);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);

  const query = React.useMemo(() => {
    const values: Record<string, QueryValue> = { ...(config.queryDefaults ?? {}) };
    if (config.paginated !== false) {
      values.page = page;
      values.limit = limit;
    }
    if (config.plantScoped) values.plantId = plantId ?? undefined;
    if (config.searchParam !== false && debouncedSearch) {
      values[config.searchParam ?? "search"] = debouncedSearch;
    }
    for (const [key, value] of Object.entries(filters)) {
      if (value) values[key] = value;
    }
    if (config.defaultSort) values.sort = config.defaultSort;
    return values;
  }, [config, page, limit, plantId, debouncedSearch, filters]);

  const listQuery = useQuery({
    queryKey: [config.id, query],
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<{ items: Row[]; meta?: PaginationMeta }> => {
      if (config.paginated === false) {
        const payload = await apiGet<{ data: Row[] }>(config.endpoint, query);
        return { items: payload.data ?? [] };
      }
      return apiList<Row>(config.endpoint, query);
    },
  });

  const rows = listQuery.data?.items ?? [];

  const refresh = () => void queryClient.invalidateQueries({ queryKey: [config.id] });

  const updateFilter = (name: string, value: string) => {
    setFilters((current) => ({ ...current, [name]: value }));
    setPage(1);
  };

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  const canCreate = Boolean(
    config.createFields?.length && can(config.createPermission ?? config.permission),
  );

  const createDefaults = React.useMemo<Row | undefined>(() => {
    const hasPlantField = config.createFields?.some((field) => field.name === "plantId");
    return plantId && hasPlantField ? { plantId } : undefined;
  }, [config.createFields, plantId]);

  const create = async (values: Row) => {
    setCreating(true);
    try {
      await apiPost(config.endpoint, config.createTransform ? config.createTransform(values) : values);
      toast.success(`${config.createTitle ?? config.title} created`);
      setCreateOpen(false);
      setPage(1);
      await queryClient.invalidateQueries();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not create the record.");
      throw error;
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={config.title}
        description={config.description}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={refresh} loading={listQuery.isFetching}>
              <RefreshCw className="size-3.5" /> Refresh
            </Button>
            {canCreate ? (
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="size-3.5" /> New {config.createTitle ?? "record"}
              </Button>
            ) : null}
          </div>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border p-3 sm:flex-row sm:items-center">
          {config.searchParam !== false ? (
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder={config.searchPlaceholder ?? "Search…"}
                className="pl-8"
              />
            </div>
          ) : null}

          {config.filters?.length ? (
            <div className="flex flex-wrap items-center gap-2">
              {config.filters.map((filter) => (
                <div key={filter.name} className={cn("flex items-center gap-1.5", filter.width)}>
                  <Label className="sr-only" htmlFor={`${config.id}-${filter.name}`}>
                    {filter.label}
                  </Label>
                  <Select
                    id={`${config.id}-${filter.name}`}
                    value={filters[filter.name] ?? ""}
                    onChange={(event) => updateFilter(filter.name, event.target.value)}
                    className="h-9 min-w-36 text-xs"
                  >
                    <option value="">{filter.label}: all</option>
                    {filter.options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </div>
              ))}
            </div>
          ) : null}

          <div className="flex items-center gap-2 sm:ml-auto">
            {activeFilterCount > 0 || search ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setFilters({});
                  setSearch("");
                  setPage(1);
                }}
              >
                <X className="size-3.5" /> Clear
              </Button>
            ) : null}
            <span className="hidden items-center gap-1 text-[11px] text-muted-foreground sm:flex">
              <SlidersHorizontal className="size-3.5" />
              {listQuery.data?.meta?.total ?? rows.length} record
              {(listQuery.data?.meta?.total ?? rows.length) === 1 ? "" : "s"}
            </span>
          </div>
        </div>

        <DataTable
          columns={config.columns}
          rows={rows}
          loading={listQuery.isLoading}
          error={listQuery.error}
          onRetry={() => void listQuery.refetch()}
          rowHref={config.rowHref}
          rowActions={config.rowActions}
          emptyTitle={config.emptyTitle}
          emptyDescription={config.emptyDescription}
          emptyAction={
            canCreate ? (
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="size-3.5" /> New {config.createTitle ?? "record"}
              </Button>
            ) : undefined
          }
        />

        {config.paginated !== false ? (
          <Pagination
            meta={listQuery.data?.meta}
            page={page}
            limit={limit}
            busy={listQuery.isFetching}
            onPageChange={setPage}
            onLimitChange={(value) => {
              setLimit(value);
              setPage(1);
            }}
          />
        ) : null}
      </Card>

      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={`New ${config.createTitle ?? config.title.replace(/s$/, "")}`}
        description={config.description}
        size="lg"
      >
        {createOpen && config.createFields ? (
          <DynamicForm
            fields={config.createFields}
            defaultValues={createDefaults}
            submitLabel={creating ? "Creating…" : "Create"}
            onCancel={() => setCreateOpen(false)}
            onSubmit={create}
          />
        ) : null}
      </Dialog>
    </div>
  );
}
