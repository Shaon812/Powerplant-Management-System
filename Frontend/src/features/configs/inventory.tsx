"use client";

import * as React from "react";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { text } from "@/lib/rows";
import { STOCK_TRANSACTION_TYPES, RESERVATION_STATUSES, YES_NO } from "@/config/options";
import type { ResourceConfig } from "../types";

export const warehousesConfig: ResourceConfig = {
  id: "warehouses",
  title: "Warehouses",
  description: "Plant-scoped storage locations for spare parts and consumables.",
  endpoint: "/warehouses",
  permission: "inventory:read",
  createPermission: "inventory:create",
  createTitle: "Warehouse",
  plantScoped: true,
  paginated: false,
  searchParam: false,
  columns: [
    { key: "code", header: "Code", render: (row) => <span className="font-mono text-xs">{text(row, "code")}</span> },
    { key: "name", header: "Warehouse" },
    { key: "location", header: "Location", render: (row) => text(row, "location") },
    {
      key: "_count.stocks",
      header: "Stock lines",
      align: "right",
      render: (row) => formatNumber(row._count?.stocks ?? 0, 0),
    },
    {
      key: "_count.transactions",
      header: "Movements",
      align: "right",
      render: (row) => formatNumber(row._count?.transactions ?? 0, 0),
    },
    {
      key: "isActive",
      header: "State",
      render: (row) => (row.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="slate">Inactive</Badge>),
    },
  ],
  createFields: [
    { name: "plantId", label: "Plant", type: "lookup", lookup: "plants", required: true },
    { name: "code", label: "Warehouse code", required: true },
    { name: "name", label: "Warehouse name", required: true },
    { name: "location", label: "Location" },
    { name: "isActive", label: "Active", type: "checkbox", defaultValue: true },
  ],
};

export const itemsConfig: ResourceConfig = {
  id: "inventory-items",
  title: "Inventory items",
  description: "Global item master with reorder levels and per-warehouse stock.",
  endpoint: "/inventory-items",
  permission: "inventory:read",
  createPermission: "inventory:create",
  createTitle: "Item",
  plantScoped: false,
  defaultSort: "name",
  filters: [
    { name: "isCritical", label: "Critical", options: YES_NO },
    { name: "lowStockOnly", label: "Low stock", options: YES_NO },
    { name: "isActive", label: "Active", options: YES_NO },
  ],
  columns: [
    { key: "code", header: "Code", render: (row) => <span className="font-mono text-xs">{text(row, "code")}</span> },
    {
      key: "name",
      header: "Item",
      render: (row) => (
        <div>
          <p className="font-medium">{text(row, "name")}</p>
          <p className="text-[10px] text-muted-foreground">{text(row, "category")}</p>
        </div>
      ),
    },
    { key: "unit", header: "Unit" },
    {
      key: "onHand",
      header: "On hand",
      align: "right",
      render: (row) => (
        <span className={row.isLowStock ? "font-semibold text-amber-600" : undefined}>
          {formatNumber(row.totalQuantity, 2)}
        </span>
      ),
    },
    { key: "reorderLevel", header: "Reorder at", align: "right", render: (row) => formatNumber(row.reorderLevel, 2) },
    { key: "unitCost", header: "Unit cost", align: "right", render: (row) => formatMoney(row.unitCost) },
    {
      key: "isCritical",
      header: "Criticality",
      render: (row) => (row.isCritical ? <Badge tone="red">Critical</Badge> : <Badge tone="slate">Standard</Badge>),
    },
  ],
  createFields: [
    { name: "code", label: "Item code", required: true },
    { name: "name", label: "Item name", required: true },
    { name: "category", label: "Category", required: true },
    { name: "unit", label: "Unit of measure", required: true, placeholder: "pcs, kg, L" },
    { name: "minStock", label: "Minimum stock", type: "number", defaultValue: 0 },
    { name: "reorderLevel", label: "Reorder level", type: "number", defaultValue: 0 },
    { name: "unitCost", label: "Unit cost", type: "number", defaultValue: 0 },
    { name: "isCritical", label: "Critical spare", type: "checkbox" },
    { name: "isActive", label: "Active", type: "checkbox", defaultValue: true },
    { name: "description", label: "Description", type: "textarea", span: 2 },
  ],
};

export const stockConfig: ResourceConfig = {
  id: "stock",
  title: "Stock balances",
  description: "On-hand and reserved quantities per warehouse. Use row actions to move stock.",
  endpoint: "/stock",
  permission: "inventory:read",
  plantScoped: false,
  paginated: false,
  searchParam: false,
  filters: [{ name: "lowStockOnly", label: "Low stock", options: YES_NO }],
  columns: [
    {
      key: "item",
      header: "Item",
      render: (row) => (
        <div>
          <p className="font-medium">{text(row, "item.name")}</p>
          <p className="font-mono text-[10px] text-muted-foreground">{text(row, "item.code")}</p>
        </div>
      ),
    },
    { key: "warehouse.name", header: "Warehouse", render: (row) => text(row, "warehouse.name") },
    {
      key: "quantity",
      header: "On hand",
      align: "right",
      render: (row) => (
        <span className={Number(row.quantity) < Number(row.item?.reorderLevel ?? 0) ? "font-semibold text-amber-600" : ""}>
          {formatNumber(row.quantity, 2)}
        </span>
      ),
    },
    { key: "reservedQuantity", header: "Reserved", align: "right", render: (row) => formatNumber(row.reservedQuantity, 2) },
    { key: "updatedAt", header: "Updated", render: (row) => formatDate(row.updatedAt, "dd MMM yyyy HH:mm") },
  ],
  rowActions: [
    {
      label: "Receive stock",
      permission: "inventory:receive",
      path: "/stock/receive",
      bodyDefaults: (row) => ({ itemId: row.itemId, warehouseId: row.warehouseId, reason: "Manual receipt" }),
      bodyFields: [
        { name: "quantity", label: "Quantity received", type: "number", required: true },
        { name: "unitCost", label: "Unit cost", type: "number" },
        { name: "reason", label: "Reason", required: true, span: 2 },
      ],
      successMessage: "Stock received",
    },
    {
      label: "Issue stock",
      permission: "inventory:issue",
      path: "/stock/issue",
      bodyDefaults: (row) => ({ itemId: row.itemId, warehouseId: row.warehouseId }),
      bodyFields: [
        { name: "quantity", label: "Quantity issued", type: "number", required: true },
        { name: "reason", label: "Reason", required: true, span: 2 },
      ],
      successMessage: "Stock issued",
    },
    {
      label: "Adjust balance",
      permission: "inventory:adjust",
      path: "/stock/adjust",
      bodyDefaults: (row) => ({ itemId: row.itemId, warehouseId: row.warehouseId }),
      bodyFields: [
        { name: "quantity", label: "New quantity", type: "number", required: true },
        { name: "reason", label: "Reason", required: true, span: 2 },
      ],
      successMessage: "Stock adjusted",
    },
    {
      label: "Transfer stock",
      permission: "inventory:issue",
      path: "/stock/transfer",
      bodyDefaults: (row) => ({ itemId: row.itemId, fromWarehouseId: row.warehouseId }),
      bodyFields: [
        { name: "toWarehouseId", label: "Destination warehouse", type: "lookup", lookup: "warehouses", required: true },
        { name: "quantity", label: "Quantity", type: "number", required: true },
        { name: "reason", label: "Reason", required: true, span: 2 },
      ],
      successMessage: "Stock transferred",
    },
  ],
};

export const transactionsConfig: ResourceConfig = {
  id: "stock-transactions",
  title: "Stock transactions",
  description: "Immutable movement ledger for every stock change.",
  endpoint: "/stock-transactions",
  permission: "inventory:read",
  plantScoped: false,
  filters: [{ name: "type", label: "Type", options: STOCK_TRANSACTION_TYPES }],
  columns: [
    { key: "createdAt", header: "When", render: (row) => formatDate(row.createdAt, "dd MMM yyyy HH:mm") },
    {
      key: "item.name",
      header: "Item",
      render: (row) => (
        <div>
          <p className="font-medium">{text(row, "item.name")}</p>
          <p className="text-[10px] text-muted-foreground">{text(row, "warehouse.name")}</p>
        </div>
      ),
    },
    { key: "type", header: "Type", render: (row) => <StatusBadge value={row.type} /> },
    { key: "quantity", header: "Quantity", align: "right", render: (row) => formatNumber(row.quantity, 2) },
    { key: "balanceAfter", header: "Balance", align: "right", render: (row) => formatNumber(row.balanceAfter, 2) },
    { key: "reason", header: "Reason", render: (row) => text(row, "reason") },
  ],
};

export const reservationsConfig: ResourceConfig = {
  id: "stock-reservations",
  title: "Stock reservations",
  description: "Quantity held for work orders without leaving the warehouse.",
  endpoint: "/stock-reservations",
  permission: "inventory:read",
  createPermission: "inventory:issue",
  createTitle: "Reservation",
  plantScoped: false,
  paginated: false,
  filters: [{ name: "status", label: "Status", options: RESERVATION_STATUSES }],
  columns: [
    {
      key: "item.name",
      header: "Item",
      render: (row) => (
        <div>
          <p className="font-medium">{text(row, "item.name")}</p>
          <p className="text-[10px] text-muted-foreground">{text(row, "warehouse.name")}</p>
        </div>
      ),
    },
    { key: "quantity", header: "Quantity", align: "right", render: (row) => formatNumber(row.quantity, 2) },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    { key: "expiresAt", header: "Expires", render: (row) => formatDate(row.expiresAt) },
    { key: "createdAt", header: "Created", render: (row) => formatDate(row.createdAt, "dd MMM yyyy") },
  ],
  createFields: [
    { name: "itemId", label: "Item", type: "lookup", lookup: "items", required: true, span: 2 },
    { name: "warehouseId", label: "Warehouse", type: "lookup", lookup: "warehouses", required: true },
    { name: "workOrderId", label: "Work order", type: "lookup", lookup: "workOrders" },
    { name: "quantity", label: "Quantity", type: "number", required: true },
    { name: "expiresAt", label: "Expires on", type: "date" },
  ],
  rowActions: [
    {
      label: "Release reservation",
      path: (row) => `/stock-reservations/${row.id}/release`,
      permission: "inventory:issue",
      when: (row) => row.status === "ACTIVE",
      confirm: "Release this reservation back to available stock?",
    },
  ],
};

export const goodsReceiptsConfig: ResourceConfig = {
  id: "goods-receipts",
  title: "Goods receipts",
  description: "Received goods that increase stock balances.",
  endpoint: "/goods-receipts",
  permission: "inventory:read",
  createPermission: "inventory:receive",
  createTitle: "Goods receipt",
  plantScoped: false,
  columns: [
    { key: "code", header: "Receipt", render: (row) => <span className="font-mono text-xs">{text(row, "code")}</span> },
    { key: "warehouse.name", header: "Warehouse", render: (row) => text(row, "warehouse.name") },
    { key: "receivedAt", header: "Received", render: (row) => formatDate(row.receivedAt, "dd MMM yyyy HH:mm") },
    {
      key: "items",
      header: "Lines",
      align: "right",
      render: (row) => formatNumber(Array.isArray(row.items) ? row.items.length : 0, 0),
    },
    { key: "notes", header: "Notes", render: (row) => text(row, "notes") },
  ],
  createFields: [
    { name: "warehouseId", label: "Warehouse", type: "lookup", lookup: "warehouses", required: true },
    { name: "purchaseOrderId", label: "Purchase order", type: "lookup", lookup: "purchaseOrders" },
    {
      name: "items",
      label: "Received items",
      type: "repeater",
      required: true,
      span: 2,
      itemLabel: "Line",
      addLabel: "Add item line",
      itemFields: [
        {
          name: "itemId",
          label: "Inventory item",
          type: "lookup",
          lookup: "items",
          required: true,
          span: 2,
        },
        { name: "quantity", label: "Quantity", type: "number", min: 0, required: true },
        { name: "unitCost", label: "Unit cost", type: "number", min: 0, required: true },
      ],
    },
    { name: "notes", label: "Notes", type: "textarea", span: 2 },
  ],
};

export const goodsIssuesConfig: ResourceConfig = {
  id: "goods-issues",
  title: "Goods issues",
  description: "Issued goods that reduce stock balances.",
  endpoint: "/goods-issues",
  permission: "inventory:read",
  createPermission: "inventory:issue",
  createTitle: "Goods issue",
  plantScoped: false,
  columns: [
    { key: "code", header: "Issue", render: (row) => <span className="font-mono text-xs">{text(row, "code")}</span> },
    { key: "warehouse.name", header: "Warehouse", render: (row) => text(row, "warehouse.name") },
    { key: "issuedAt", header: "Issued", render: (row) => formatDate(row.issuedAt, "dd MMM yyyy HH:mm") },
    {
      key: "items",
      header: "Lines",
      align: "right",
      render: (row) => formatNumber(Array.isArray(row.items) ? row.items.length : 0, 0),
    },
    { key: "notes", header: "Notes", render: (row) => text(row, "notes") },
  ],
  createFields: [
    { name: "warehouseId", label: "Warehouse", type: "lookup", lookup: "warehouses", required: true },
    { name: "issuedToId", label: "Issued to (user)", type: "lookup", lookup: "users" },
    { name: "workOrderId", label: "Work order", type: "lookup", lookup: "workOrders" },
    {
      name: "items",
      label: "Issued items",
      type: "repeater",
      required: true,
      span: 2,
      itemLabel: "Line",
      addLabel: "Add item line",
      itemFields: [
        {
          name: "itemId",
          label: "Inventory item",
          type: "lookup",
          lookup: "items",
          required: true,
          span: 2,
        },
        { name: "quantity", label: "Quantity", type: "number", min: 0, required: true },
      ],
    },
    { name: "notes", label: "Notes", type: "textarea", span: 2 },
  ],
};
