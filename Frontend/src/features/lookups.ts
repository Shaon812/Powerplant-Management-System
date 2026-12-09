"use client";

import { useQuery } from "@tanstack/react-query";
import { apiGet, apiList } from "@/lib/api";
import type { Row } from "@/lib/types";

export interface LookupDefinition {
  endpoint: string;
  paginated: boolean;
  plantScoped?: boolean;
  valueKey?: string;
  label: (row: Row) => string;
  query?: Record<string, string | number>;
}

const short = (value: unknown) => (value === null || value === undefined ? "" : String(value));

export const LOOKUPS = {
  plants: {
    endpoint: "/plants",
    paginated: true,
    label: (row) => `${short(row.code)} — ${short(row.name)}`,
  },
  units: {
    endpoint: "/units",
    paginated: true,
    plantScoped: true,
    label: (row) => `${row.plant?.code ? `${short(row.plant.code)} · ` : ""}${short(row.code)} — ${short(row.name)}`,
  },
  equipment: {
    endpoint: "/equipment",
    paginated: true,
    plantScoped: true,
    label: (row) => `${short(row.code)} — ${short(row.name)}`,
  },
  equipmentCategories: {
    endpoint: "/equipment-categories",
    paginated: false,
    label: (row) => `${short(row.code)} — ${short(row.name)}`,
  },
  users: {
    endpoint: "/users",
    paginated: true,
    label: (row) => `${short(row.firstName)} ${short(row.lastName)} · ${short(row.email)}`,
  },
  departments: {
    endpoint: "/departments",
    paginated: false,
    label: (row) => `${short(row.code)} — ${short(row.name)}`,
  },
  incidents: {
    endpoint: "/safety-incidents",
    paginated: true,
    plantScoped: true,
    label: (row) => `${short(row.code)} — ${short(row.title)}`,
  },
  hazards: {
    endpoint: "/hazards",
    paginated: true,
    plantScoped: true,
    label: (row) => short(row.title),
  },
  employees: {
    endpoint: "/employees",
    paginated: true,
    plantScoped: true,
    label: (row) => `${short(row.employeeNo)} — ${short(row.firstName)} ${short(row.lastName)}`,
  },
  warehouses: {
    endpoint: "/warehouses",
    paginated: false,
    plantScoped: true,
    label: (row) => `${short(row.code)} — ${short(row.name)}`,
  },
  items: {
    endpoint: "/inventory-items",
    paginated: true,
    label: (row) => `${short(row.code)} — ${short(row.name)} (${short(row.unit)})`,
  },
  suppliers: {
    endpoint: "/suppliers",
    paginated: true,
    label: (row) => `${short(row.code)} — ${short(row.name)}`,
  },
  purchaseOrders: {
    endpoint: "/purchase-orders",
    paginated: true,
    plantScoped: true,
    label: (row) => `${short(row.code)} — ${short(row.supplier?.name ?? row.status)}`,
  },
  requisitions: {
    endpoint: "/purchase-requisitions",
    paginated: true,
    plantScoped: true,
    label: (row) => `${short(row.code)} — ${short(row.status)}`,
  },
  shiftDefinitions: {
    endpoint: "/shift-definitions",
    paginated: false,
    plantScoped: true,
    label: (row) => `${short(row.code)} — ${short(row.name)}`,
  },
  workOrders: {
    endpoint: "/work-orders",
    paginated: true,
    plantScoped: true,
    label: (row) => `${short(row.code)} — ${short(row.title)}`,
  },
  maintenancePlans: {
    endpoint: "/maintenance-plans",
    paginated: true,
    plantScoped: true,
    label: (row) => `${short(row.code)} — ${short(row.name)}`,
  },
  documentCategories: {
    endpoint: "/document-categories",
    paginated: false,
    label: (row) => `${short(row.code)} — ${short(row.name)}`,
  },
  skills: {
    endpoint: "/skills",
    paginated: false,
    label: (row) => `${short(row.code)} — ${short(row.name)}`,
  },
  roles: {
    endpoint: "/rbac/roles",
    paginated: false,
    valueKey: "code",
    label: (row) => `${short(row.name)} (${short(row.code)})`,
  },
} satisfies Record<string, LookupDefinition>;

export type LookupKey = keyof typeof LOOKUPS;

export interface LookupOption {
  value: string;
  label: string;
}

async function fetchLookup(key: LookupKey, plantId?: string | null): Promise<Row[]> {
  const definition = LOOKUPS[key] as LookupDefinition;
  const query: Record<string, string | number | undefined> = {
    ...(definition.query ?? {}),
    ...(definition.plantScoped && plantId ? { plantId } : {}),
  };

  if (definition.paginated) {
    const result = await apiList<Row>(definition.endpoint, { ...query, limit: 100, page: 1 });
    return result.items;
  }

  const payload = await apiGet<{ data: Row[] }>(definition.endpoint, query);
  return payload.data ?? [];
}

export function useLookupOptions(key: LookupKey | undefined, plantId?: string | null, enabled = true) {
  const query = useQuery({
    queryKey: ["lookup", key, plantId ?? null],
    queryFn: async () => {
      if (!key) return [];
      const definition = LOOKUPS[key] as LookupDefinition;
      const rows = await fetchLookup(key, plantId);
      return rows.map<LookupOption>((row) => ({
        value: String(row[definition.valueKey ?? "id"]),
        label: definition.label(row),
      }));
    },
    enabled: Boolean(key) && enabled,
    staleTime: 5 * 60_000,
  });

  return {
    options: query.data ?? [],
    loading: query.isLoading,
  };
}
