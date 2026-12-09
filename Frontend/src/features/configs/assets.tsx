"use client";

import * as React from "react";
import type { Row } from "@/lib/types";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, formatNumber } from "@/lib/format";
import { text, toNumber } from "@/lib/rows";
import {
  CRITICALITIES,
  EQUIPMENT_CONDITIONS,
  EQUIPMENT_STATUSES,
  PLANT_STATUSES,
  PLANT_TYPES,
  UNIT_STATUSES,
} from "@/config/options";
import type { DetailConfig, ResourceConfig } from "../types";

const plantLookup = { name: "plantId", label: "Plant", type: "lookup", lookup: "plants", required: true } as const;

export const plantsConfig: ResourceConfig = {
  id: "plants",
  title: "Plants",
  description: "Generation sites, installed capacity and lifecycle status.",
  endpoint: "/plants",
  permission: "plant:read",
  createPermission: "plant:create",
  createTitle: "Plant",
  plantScoped: false,
  defaultSort: "name",
  rowHref: (row) => `/assets/plants/${row.id}`,
  columns: [
    { key: "code", header: "Code", render: (row) => <span className="font-mono text-xs">{text(row, "code")}</span> },
    {
      key: "name",
      header: "Plant",
      render: (row) => (
        <div>
          <p className="font-medium">{text(row, "name")}</p>
          <p className="text-[10px] text-muted-foreground">{text(row, "location")}</p>
        </div>
      ),
    },
    { key: "type", header: "Type", render: (row) => <Badge tone="blue">{text(row, "type")}</Badge> },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    {
      key: "installedCapacityMw",
      header: "Capacity",
      align: "right",
      render: (row) => `${formatNumber(row.installedCapacityMw, 1)} MW`,
    },
    {
      key: "counts.units",
      header: "Units",
      align: "right",
      render: (row) => formatNumber(toNumber(row.counts?.units), 0),
    },
  ],
  createFields: [
    { name: "code", label: "Plant code", required: true, placeholder: "GTPP" },
    { name: "name", label: "Plant name", required: true },
    { name: "type", label: "Plant type", type: "select", options: PLANT_TYPES, required: true, defaultValue: "THERMAL" },
    { name: "status", label: "Status", type: "select", options: PLANT_STATUSES, defaultValue: "ACTIVE" },
    { name: "installedCapacityMw", label: "Installed capacity (MW)", type: "number", required: true },
    { name: "timezone", label: "Timezone", defaultValue: "UTC", placeholder: "Asia/Dhaka" },
    { name: "location", label: "Location" },
    { name: "country", label: "Country" },
    { name: "commissionedAt", label: "Commissioned on", type: "date" },
    { name: "description", label: "Description", type: "textarea", span: 2 },
  ],
  rowActions: [
    {
      label: "Archive plant",
      method: "DELETE",
      permission: "plant:delete",
      path: (row) => `/plants/${row.id}`,
      confirm: "Archive this plant? Units and equipment stay intact but the plant is hidden from lists.",
      variant: "destructive",
    },
  ],
  emptyTitle: "No plants",
  emptyDescription: "Create the first generation site to start planning operations.",
};

export const plantDetail: DetailConfig = {
  id: "plants",
  endpoint: "/plants",
  permission: "plant:read",
  backHref: "/assets/plants",
  backLabel: "Plants",
  title: (row) => row.name,
  subtitle: (row) => `${text(row, "code")} · ${text(row, "type")} · ${text(row, "timezone")}`,
  badge: (row) => row.status,
  sections: [
    {
      title: "Plant profile",
      fields: [
        { label: "Code", value: (row) => <span className="font-mono">{text(row, "code")}</span> },
        { label: "Type", value: (row) => text(row, "type") },
        { label: "Status", value: (row) => <StatusBadge value={row.status} /> },
        { label: "Installed capacity", value: (row) => `${formatNumber(row.installedCapacityMw, 1)} MW` },
        { label: "Commissioned", value: (row) => formatDate(row.commissionedAt) },
        { label: "Timezone", value: (row) => text(row, "timezone") },
        { label: "Location", value: (row) => text(row, "location") },
        { label: "Country", value: (row) => text(row, "country") },
        { label: "Description", value: (row) => text(row, "description"), span: 2 },
      ],
    },
    {
      title: "Scope",
      fields: [
        { label: "Units", value: (row) => formatNumber(toNumber(row.counts?.units), 0) },
        { label: "Equipment", value: (row) => formatNumber(toNumber(row.counts?.equipment), 0) },
        { label: "Employees", value: (row) => formatNumber(toNumber(row.counts?.employees), 0) },
      ],
    },
  ],
  editPermission: "plant:update",
  editFields: [
    { name: "name", label: "Plant name", required: true },
    { name: "code", label: "Code", required: true },
    { name: "type", label: "Type", type: "select", options: PLANT_TYPES, required: true },
    { name: "status", label: "Status", type: "select", options: PLANT_STATUSES },
    { name: "installedCapacityMw", label: "Capacity (MW)", type: "number", required: true },
    { name: "timezone", label: "Timezone" },
    { name: "location", label: "Location" },
    { name: "country", label: "Country" },
    { name: "commissionedAt", label: "Commissioned on", type: "date" },
    { name: "description", label: "Description", type: "textarea", span: 2 },
  ],
};

export const unitsConfig: ResourceConfig = {
  id: "units",
  title: "Generating units",
  description: "Unit capacity, operating status and plant assignment.",
  endpoint: "/units",
  permission: "unit:read",
  createPermission: "unit:create",
  createTitle: "Unit",
  plantScoped: true,
  defaultSort: "code",
  columns: [
    { key: "code", header: "Unit", render: (row) => <span className="font-mono text-xs">{text(row, "code")}</span> },
    { key: "name", header: "Name" },
    { key: "plant.code", header: "Plant", render: (row) => text(row, "plant.code") },
    {
      key: "capacityMw",
      header: "Capacity",
      align: "right",
      render: (row) => `${formatNumber(row.capacityMw, 1)} MW`,
    },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    {
      key: "counts.equipment",
      header: "Assets",
      align: "right",
      render: (row) => formatNumber(toNumber(row.counts?.equipment), 0),
    },
  ],
  filters: [{ name: "status", label: "Status", options: UNIT_STATUSES }],
  createFields: [
    plantLookup,
    { name: "code", label: "Unit code", required: true, placeholder: "U1" },
    { name: "name", label: "Unit name", required: true },
    { name: "capacityMw", label: "Capacity (MW)", type: "number", required: true },
    { name: "status", label: "Status", type: "select", options: UNIT_STATUSES, defaultValue: "SHUTDOWN" },
    { name: "commissionedAt", label: "Commissioned on", type: "date" },
    { name: "description", label: "Description", type: "textarea", span: 2 },
  ],
  rowActions: [
    {
      label: "Change status",
      method: "PATCH",
      permission: "unit:update",
      path: (row) => `/units/${row.id}`,
      bodyFields: [{ name: "status", label: "New status", type: "select", options: UNIT_STATUSES, required: true }],
      bodyDefaults: { status: "RUNNING" },
      successMessage: "Unit status updated",
    },
    {
      label: "Delete unit",
      method: "DELETE",
      permission: "unit:delete",
      path: (row) => `/units/${row.id}`,
      confirm: "Delete this unit? This is only possible when no dependent records exist.",
      variant: "destructive",
    },
  ],
};

const EquipmentHistory = ({ record }: { record: Row; refresh: () => void }) => {
  const history = Array.isArray(record.statusHistory) ? (record.statusHistory as Row[]) : [];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent status history</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {history.length === 0 ? (
          <p className="text-xs text-muted-foreground">No status changes recorded.</p>
        ) : null}
        {history.map((entry) => (
          <div key={entry.id} className="flex items-center gap-3 rounded-md border border-border/70 px-3 py-2">
            <StatusBadge value={entry.status} />
            <p className="min-w-0 flex-1 truncate text-xs">{text(entry, "reason")}</p>
            <span className="text-[10px] text-muted-foreground">{formatDate(entry.changedAt, "dd MMM yyyy HH:mm")}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

export const equipmentConfig: ResourceConfig = {
  id: "equipment",
  title: "Equipment",
  description: "Plant assets, criticality, condition and maintenance readiness.",
  endpoint: "/equipment",
  permission: "equipment:read",
  createPermission: "equipment:create",
  createTitle: "Equipment",
  plantScoped: true,
  defaultSort: "code",
  rowHref: (row) => `/assets/equipment/${row.id}`,
  columns: [
    { key: "code", header: "Code", render: (row) => <span className="font-mono text-xs">{text(row, "code")}</span> },
    {
      key: "name",
      header: "Equipment",
      render: (row) => (
        <div>
          <p className="font-medium">{text(row, "name")}</p>
          <p className="text-[10px] text-muted-foreground">{text(row, "category.name")}</p>
        </div>
      ),
    },
    { key: "plant.code", header: "Plant", render: (row) => text(row, "plant.code") },
    { key: "unit.code", header: "Unit", render: (row) => text(row, "unit.code") },
    { key: "criticality", header: "Criticality", render: (row) => <StatusBadge value={row.criticality} /> },
    { key: "condition", header: "Condition", render: (row) => <StatusBadge value={row.condition} /> },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
  ],
  filters: [
    { name: "status", label: "Status", options: EQUIPMENT_STATUSES },
    { name: "criticality", label: "Criticality", options: CRITICALITIES },
  ],
  createFields: [
    plantLookup,
    { name: "unitId", label: "Unit", type: "lookup", lookup: "units" },
    { name: "categoryId", label: "Category", type: "lookup", lookup: "equipmentCategories", required: true },
    { name: "code", label: "Asset code", required: true, placeholder: "GTPP-TURB-001" },
    { name: "name", label: "Asset name", required: true },
    { name: "manufacturer", label: "Manufacturer" },
    { name: "model", label: "Model" },
    { name: "serialNumber", label: "Serial number" },
    { name: "criticality", label: "Criticality", type: "select", options: CRITICALITIES, defaultValue: "MEDIUM" },
    { name: "condition", label: "Condition", type: "select", options: EQUIPMENT_CONDITIONS, defaultValue: "GOOD" },
    { name: "status", label: "Status", type: "select", options: EQUIPMENT_STATUSES, defaultValue: "OPERATIONAL" },
    { name: "installedAt", label: "Installed on", type: "date" },
    { name: "warrantyExpiresAt", label: "Warranty expires", type: "date" },
    { name: "ratedCapacity", label: "Rated capacity", type: "number" },
    { name: "notes", label: "Notes", type: "textarea", span: 2 },
  ],
  rowActions: [
    {
      label: "Archive equipment",
      method: "DELETE",
      permission: "equipment:delete",
      path: (row) => `/equipment/${row.id}`,
      confirm: "Archive this equipment record?",
      variant: "destructive",
    },
  ],
};

export const equipmentDetail: DetailConfig = {
  id: "equipment",
  endpoint: "/equipment",
  permission: "equipment:read",
  backHref: "/assets/equipment",
  backLabel: "Equipment",
  title: (row) => row.name,
  subtitle: (row) => `${text(row, "code")} · ${text(row, "plant.name")} ${text(row, "unit.code") ? `· ${text(row, "unit.code")}` : ""}`,
  badge: (row) => row.status,
  actions: [
    {
      label: "Update condition",
      method: "PATCH",
      permission: "equipment:update",
      path: (row) => `/equipment/${row.id}`,
      bodyFields: [
        { name: "condition", label: "Condition", type: "select", options: EQUIPMENT_CONDITIONS, required: true },
        { name: "status", label: "Status", type: "select", options: EQUIPMENT_STATUSES },
      ],
      bodyDefaults: { condition: "GOOD" },
    },
  ],
  sections: [
    {
      title: "Asset identity",
      fields: [
        { label: "Code", value: (row) => <span className="font-mono">{text(row, "code")}</span> },
        { label: "Category", value: (row) => text(row, "category.name") },
        { label: "Manufacturer", value: (row) => text(row, "manufacturer") },
        { label: "Model", value: (row) => text(row, "model") },
        { label: "Serial number", value: (row) => text(row, "serialNumber") },
        { label: "Parent asset", value: (row) => text(row, "parent.name") },
        { label: "Rated capacity", value: (row) => (row.ratedCapacity != null ? `${formatNumber(row.ratedCapacity, 2)}` : "—") },
        { label: "Criticality", value: (row) => <StatusBadge value={row.criticality} /> },
        { label: "Condition", value: (row) => <StatusBadge value={row.condition} /> },
        { label: "Status", value: (row) => <StatusBadge value={row.status} /> },
      ],
    },
    {
      title: "Location & lifecycle",
      fields: [
        { label: "Plant", value: (row) => text(row, "plant.name") },
        { label: "Unit", value: (row) => text(row, "unit.name") },
        { label: "System", value: (row) => text(row, "system.name") },
        { label: "Installed", value: (row) => formatDate(row.installedAt) },
        { label: "Warranty expires", value: (row) => formatDate(row.warrantyExpiresAt) },
        { label: "Notes", value: (row) => text(row, "notes"), span: 2 },
      ],
    },
  ],
  editPermission: "equipment:update",
  editFields: [
    { name: "name", label: "Asset name", required: true },
    { name: "code", label: "Asset code", required: true },
    { name: "manufacturer", label: "Manufacturer" },
    { name: "model", label: "Model" },
    { name: "serialNumber", label: "Serial number" },
    { name: "criticality", label: "Criticality", type: "select", options: CRITICALITIES },
    { name: "condition", label: "Condition", type: "select", options: EQUIPMENT_CONDITIONS },
    { name: "status", label: "Status", type: "select", options: EQUIPMENT_STATUSES },
    { name: "installedAt", label: "Installed on", type: "date" },
    { name: "warrantyExpiresAt", label: "Warranty expires", type: "date" },
    { name: "notes", label: "Notes", type: "textarea", span: 2 },
  ],
  render: EquipmentHistory,
};

export const equipmentCategoriesConfig: ResourceConfig = {
  id: "equipment-categories",
  title: "Equipment categories",
  description: "Classification tree used by the asset register.",
  endpoint: "/equipment-categories",
  permission: "equipment_category:read",
  createPermission: "equipment_category:create",
  createTitle: "Category",
  plantScoped: false,
  paginated: false,
  searchParam: false,
  columns: [
    { key: "code", header: "Code", render: (row) => <span className="font-mono text-xs">{text(row, "code")}</span> },
    { key: "name", header: "Category" },
    { key: "description", header: "Description", render: (row) => text(row, "description") },
    {
      key: "equipmentCount",
      header: "Assets",
      align: "right",
      render: (row) => formatNumber(toNumber(row.equipmentCount), 0),
    },
  ],
  createFields: [
    { name: "code", label: "Category code", required: true, placeholder: "TURBINE" },
    { name: "name", label: "Category name", required: true },
    { name: "parentId", label: "Parent category", type: "lookup", lookup: "equipmentCategories" },
    { name: "description", label: "Description", type: "textarea", span: 2 },
  ],
};

export const departmentsConfig: ResourceConfig = {
  id: "departments",
  title: "Departments",
  description: "Plant departments used by users, employees and procurement.",
  endpoint: "/departments",
  permission: "department:read",
  createPermission: "department:create",
  createTitle: "Department",
  plantScoped: false,
  paginated: false,
  columns: [
    { key: "code", header: "Code", render: (row) => <span className="font-mono text-xs">{text(row, "code")}</span> },
    { key: "name", header: "Department" },
    { key: "plant.name", header: "Plant", render: (row) => text(row, "plant.name") },
    {
      key: "employeeCount",
      header: "Employees",
      align: "right",
      render: (row) => formatNumber(toNumber(row.employeeCount), 0),
    },
    {
      key: "userCount",
      header: "Users",
      align: "right",
      render: (row) => formatNumber(toNumber(row.userCount), 0),
    },
  ],
  createFields: [
    plantLookup,
    { name: "code", label: "Department code", required: true },
    { name: "name", label: "Department name", required: true },
    { name: "description", label: "Description", type: "textarea", span: 2 },
  ],
  rowActions: [
    {
      label: "Delete department",
      method: "DELETE",
      permission: "department:update",
      path: (row) => `/departments/${row.id}`,
      confirm: "Delete this department?",
      variant: "destructive",
    },
  ],
};
