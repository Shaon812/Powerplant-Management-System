"use client";

import * as React from "react";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { asArray, text, toNumber } from "@/lib/rows";
import { PURCHASE_ORDER_STATUSES, REQUISITION_STATUSES } from "@/config/options";
import type { DetailConfig, ResourceConfig } from "../types";
import type { Row } from "@/lib/types";

const RequisitionLines = ({ record }: { record: Row; refresh: () => void }) => {
  const items = asArray<Row>(record.items);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Requisition lines</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        {items.length === 0 ? <p className="text-xs text-muted-foreground">No lines.</p> : null}
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-2 rounded-md border border-border/70 px-3 py-2 text-xs">
            <span className="min-w-0 flex-1 truncate">{text(item, "description")}</span>
            <span>{formatNumber(item.quantity, 2)} {text(item, "unit", "")}</span>
            <span>{formatMoney(item.estimatedUnitCost)}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

const PurchaseOrderLines = ({ record }: { record: Row; refresh: () => void }) => {
  const items = asArray<Row>(record.items);
  const receipts = asArray<Row>(record.goodsReceipts);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Order lines</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          {items.length === 0 ? <p className="text-xs text-muted-foreground">No lines.</p> : null}
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-2 rounded-md border border-border/70 px-3 py-2 text-xs">
              <span className="min-w-0 flex-1 truncate">{text(item, "description")}</span>
              <span>{formatNumber(item.quantity, 2)}</span>
              <span>{formatMoney(item.unitPrice)}</span>
              <Badge tone={Number(item.receivedQuantity) >= Number(item.quantity) ? "green" : "amber"}>
                {formatNumber(item.receivedQuantity, 0)} received
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Goods receipts</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          {receipts.length === 0 ? <p className="text-xs text-muted-foreground">Nothing received yet.</p> : null}
          {receipts.map((receipt) => (
            <div key={receipt.id} className="flex items-center justify-between rounded-md border border-border/70 px-3 py-2 text-xs">
              <span className="font-mono">{text(receipt, "code")}</span>
              <span>{formatDate(receipt.receivedAt, "dd MMM yyyy")}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};

export const suppliersConfig: ResourceConfig = {
  id: "suppliers",
  title: "Suppliers",
  description: "Approved vendors, contacts and performance ratings.",
  endpoint: "/suppliers",
  permission: "supplier:read",
  createPermission: "supplier:create",
  createTitle: "Supplier",
  plantScoped: false,
  defaultSort: "name",
  rowHref: (row) => `/procurement/suppliers/${row.id}`,
  columns: [
    { key: "code", header: "Code", render: (row) => <span className="font-mono text-xs">{text(row, "code")}</span> },
    {
      key: "name",
      header: "Supplier",
      render: (row) => (
        <div>
          <p className="font-medium">{text(row, "name")}</p>
          <p className="text-[10px] text-muted-foreground">{text(row, "email")}</p>
        </div>
      ),
    },
    { key: "contactName", header: "Contact", render: (row) => text(row, "contactName") },
    { key: "phone", header: "Phone", render: (row) => text(row, "phone") },
    {
      key: "ratings",
      header: "Rating",
      render: (row) => {
        const ratings = asArray<Row>(row.ratings);
        if (ratings.length === 0) return "—";
        const average = ratings.reduce((sum, item) => sum + toNumber(item.score), 0) / ratings.length;
        return <Badge tone={average >= 4 ? "green" : average >= 3 ? "amber" : "red"}>{average.toFixed(1)} / 5</Badge>;
      },
    },
    {
      key: "_count.purchaseOrders",
      header: "POs",
      align: "right",
      render: (row) => formatNumber(row._count?.purchaseOrders ?? 0, 0),
    },
    {
      key: "isActive",
      header: "State",
      render: (row) => (row.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="slate">Inactive</Badge>),
    },
  ],
  filters: [
    {
      name: "isActive",
      label: "Active",
      options: [
        { value: "true", label: "Active" },
        { value: "false", label: "Inactive" },
      ],
    },
  ],
  createFields: [
    { name: "code", label: "Supplier code", required: true },
    { name: "name", label: "Supplier name", required: true },
    { name: "contactName", label: "Primary contact" },
    { name: "email", label: "Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "taxId", label: "Tax ID" },
    { name: "address", label: "Address", type: "textarea", span: 2 },
    { name: "isActive", label: "Active", type: "checkbox", defaultValue: true },
  ],
  rowActions: [
    {
      label: "Add rating",
      permission: "supplier:update",
      path: (row) => `/suppliers/${row.id}/ratings`,
      bodyFields: [
        { name: "score", label: "Score (1-5)", type: "number", min: 1, max: 5, required: true },
        { name: "comment", label: "Comment", type: "textarea", span: 2 },
      ],
      successMessage: "Rating recorded",
    },
  ],
};

export const supplierDetail: DetailConfig = {
  id: "suppliers",
  endpoint: "/suppliers",
  permission: "supplier:read",
  backHref: "/procurement/suppliers",
  backLabel: "Suppliers",
  title: (row) => row.name,
  subtitle: (row) => `${text(row, "code")} · ${text(row, "email")}`,
  badge: (row) => (row.isActive ? "ACTIVE" : "INACTIVE"),
  sections: [
    {
      title: "Supplier profile",
      fields: [
        { label: "Code", value: (row) => <span className="font-mono">{text(row, "code")}</span> },
        { label: "Contact", value: (row) => text(row, "contactName") },
        { label: "Email", value: (row) => text(row, "email") },
        { label: "Phone", value: (row) => text(row, "phone") },
        { label: "Tax ID", value: (row) => text(row, "taxId") },
        { label: "Address", value: (row) => text(row, "address"), span: 2 },
      ],
    },
    {
      title: "Contacts",
      fields: [
        {
          label: "Contacts",
          span: 2,
          value: (row) => {
            const contacts = asArray<Row>(row.contacts);
            if (contacts.length === 0) return "No contacts recorded.";
            return (
              <div className="space-y-1">
                {contacts.map((contact) => (
                  <div key={contact.id} className="rounded border border-border/70 px-2 py-1 text-xs">
                    <span className="font-medium">{text(contact, "name")}</span> · {text(contact, "role")} ·{" "}
                    {text(contact, "email")}
                  </div>
                ))}
              </div>
            );
          },
        },
      ],
    },
    {
      title: "Recent ratings",
      fields: [
        {
          label: "Ratings",
          span: 2,
          value: (row) => {
            const ratings = asArray<Row>(row.ratings);
            if (ratings.length === 0) return "No ratings yet.";
            return (
              <div className="space-y-1">
                {ratings.slice(0, 6).map((rating) => (
                  <div key={rating.id} className="flex items-center gap-2 text-xs">
                    <Badge tone={toNumber(rating.score) >= 4 ? "green" : "amber"}>{rating.score} / 5</Badge>
                    <span className="text-muted-foreground">{text(rating, "comment")}</span>
                  </div>
                ))}
              </div>
            );
          },
        },
      ],
    },
  ],
  actions: [
    {
      label: "Add contact",
      permission: "supplier:update",
      path: (row) => `/suppliers/${row.id}/contacts`,
      bodyFields: [
        { name: "name", label: "Name", required: true },
        { name: "role", label: "Role" },
        { name: "email", label: "Email", type: "email" },
        { name: "phone", label: "Phone" },
      ],
      successMessage: "Contact added",
    },
    {
      label: "Add rating",
      permission: "supplier:update",
      path: (row) => `/suppliers/${row.id}/ratings`,
      bodyFields: [
        { name: "score", label: "Score (1-5)", type: "number", min: 1, max: 5, required: true },
        { name: "comment", label: "Comment", type: "textarea", span: 2 },
      ],
      successMessage: "Rating recorded",
    },
  ],
  editPermission: "supplier:update",
  editFields: [
    { name: "name", label: "Supplier name", required: true },
    { name: "contactName", label: "Primary contact" },
    { name: "email", label: "Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "address", label: "Address", type: "textarea", span: 2 },
    { name: "isActive", label: "Active", type: "checkbox" },
  ],
};

export const requisitionsConfig: ResourceConfig = {
  id: "purchase-requisitions",
  title: "Purchase requisitions",
  description: "Internal requests that progress to approved purchase orders.",
  endpoint: "/purchase-requisitions",
  permission: "procurement:read",
  createPermission: "procurement:create",
  createTitle: "Requisition",
  plantScoped: true,
  rowHref: (row) => `/procurement/requisitions/${row.id}`,
  filters: [{ name: "status", label: "Status", options: REQUISITION_STATUSES }],
  columns: [
    { key: "code", header: "Requisition", render: (row) => <span className="font-mono text-xs">{text(row, "code")}</span> },
    { key: "plant.code", header: "Plant", render: (row) => text(row, "plant.code") },
    {
      key: "items",
      header: "Lines",
      align: "right",
      render: (row) => formatNumber(Array.isArray(row.items) ? row.items.length : 0, 0),
    },
    { key: "totalEstimate", header: "Estimate", align: "right", render: (row) => formatMoney(row.totalEstimate) },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    { key: "neededBy", header: "Needed by", render: (row) => formatDate(row.neededBy) },
  ],
  createFields: [
    { name: "plantId", label: "Plant", type: "lookup", lookup: "plants", required: true },
    { name: "departmentId", label: "Department", type: "lookup", lookup: "departments" },
    { name: "neededBy", label: "Needed by", type: "date" },
    { name: "justification", label: "Justification", type: "textarea", span: 2 },
    {
      name: "items",
      label: "Requisition lines",
      type: "repeater",
      required: true,
      span: 2,
      itemLabel: "Line",
      addLabel: "Add line",
      itemFields: [
        {
          name: "description",
          label: "Description",
          required: true,
          span: 2,
          placeholder: "Bearing kit",
        },
        { name: "quantity", label: "Quantity", type: "number", min: 0, required: true },
        { name: "unit", label: "Unit", placeholder: "set, pcs, kg…" },
        { name: "estimatedUnitCost", label: "Estimated unit cost", type: "number", min: 0 },
      ],
    },
    { name: "submit", label: "Submit for approval immediately", type: "checkbox", span: 2 },
  ],
  rowActions: [
    {
      label: "Submit",
      path: (row) => `/purchase-requisitions/${row.id}/submit`,
      permission: "procurement:update",
      when: (row) => row.status === "DRAFT",
    },
    {
      label: "Decision",
      path: (row) => `/purchase-requisitions/${row.id}/decision`,
      permission: "procurement:approve",
      when: (row) => row.status === "SUBMITTED",
      bodyFields: [
        {
          name: "decision",
          label: "Decision",
          type: "select",
          options: [
            { value: "APPROVED", label: "Approve" },
            { value: "REJECTED", label: "Reject" },
          ],
          required: true,
        },
        { name: "comment", label: "Comment", type: "textarea", span: 2 },
      ],
    },
    {
      label: "Cancel",
      path: (row) => `/purchase-requisitions/${row.id}/cancel`,
      permission: "procurement:update",
      when: (row) => ["DRAFT", "SUBMITTED"].includes(row.status),
      variant: "destructive",
      confirm: "Cancel this requisition?",
    },
  ],
};

export const requisitionDetail: DetailConfig = {
  id: "purchase-requisitions",
  endpoint: "/purchase-requisitions",
  permission: "procurement:read",
  backHref: "/procurement/requisitions",
  backLabel: "Requisitions",
  title: (row) => row.code,
  subtitle: (row) => `${text(row, "plant.name")} · requested by ${text(row, "requestedById").slice(0, 8)}`,
  badge: (row) => row.status,
  actions: requisitionsConfig.rowActions,
  sections: [
    {
      title: "Requisition",
      fields: [
        { label: "Code", value: (row) => <span className="font-mono">{text(row, "code")}</span> },
        { label: "Status", value: (row) => <StatusBadge value={row.status} /> },
        { label: "Plant", value: (row) => text(row, "plant.name") },
        { label: "Needed by", value: (row) => formatDate(row.neededBy) },
        { label: "Total estimate", value: (row) => formatMoney(row.totalEstimate) },
        { label: "Purchase order", value: (row) => text(row, "purchaseOrder.code") },
        { label: "Justification", value: (row) => text(row, "justification"), span: 2 },
      ],
    },
  ],
  render: RequisitionLines,
};

export const purchaseOrdersConfig: ResourceConfig = {
  id: "purchase-orders",
  title: "Purchase orders",
  description: "Committed supplier orders and their receiving status.",
  endpoint: "/purchase-orders",
  permission: "procurement:read",
  createPermission: "procurement:create",
  createTitle: "Purchase order",
  plantScoped: true,
  rowHref: (row) => `/procurement/purchase-orders/${row.id}`,
  filters: [{ name: "status", label: "Status", options: PURCHASE_ORDER_STATUSES }],
  columns: [
    { key: "code", header: "PO", render: (row) => <span className="font-mono text-xs">{text(row, "code")}</span> },
    {
      key: "supplier.name",
      header: "Supplier",
      render: (row) => (
        <div>
          <p className="font-medium">{text(row, "supplier.name")}</p>
          <p className="text-[10px] text-muted-foreground">{text(row, "plant.code")}</p>
        </div>
      ),
    },
    { key: "orderDate", header: "Ordered", render: (row) => formatDate(row.orderDate) },
    { key: "expectedDate", header: "Expected", render: (row) => formatDate(row.expectedDate) },
    { key: "totalAmount", header: "Total", align: "right", render: (row) => formatMoney(row.totalAmount, row.currency ?? "USD") },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
  ],
  createFields: [
    { name: "supplierId", label: "Supplier", type: "lookup", lookup: "suppliers", required: true, span: 2 },
    { name: "plantId", label: "Plant", type: "lookup", lookup: "plants", required: true },
    { name: "requisitionId", label: "Source requisition", type: "lookup", lookup: "requisitions" },
    { name: "orderDate", label: "Order date", type: "date", required: true },
    { name: "expectedDate", label: "Expected date", type: "date" },
    { name: "currency", label: "Currency", defaultValue: "USD" },
    {
      name: "items",
      label: "Order lines",
      type: "repeater",
      required: true,
      span: 2,
      itemLabel: "Line",
      addLabel: "Add line",
      itemFields: [
        {
          name: "description",
          label: "Description",
          required: true,
          span: 2,
          placeholder: "Turbine oil",
        },
        { name: "quantity", label: "Quantity", type: "number", min: 0, required: true },
        { name: "unitPrice", label: "Unit price", type: "number", min: 0, required: true },
      ],
    },
    { name: "submit", label: "Submit for approval immediately", type: "checkbox", span: 2 },
  ],
  rowActions: [
    {
      label: "Submit for approval",
      path: (row) => `/purchase-orders/${row.id}/submit`,
      permission: "procurement:update",
      when: (row) => row.status === "DRAFT",
      successMessage: "Purchase order submitted for approval",
    },
    {
      label: "Decision",
      path: (row) => `/purchase-orders/${row.id}/decision`,
      permission: "procurement:approve",
      when: (row) => row.status === "PENDING_APPROVAL",
      bodyFields: [
        {
          name: "decision",
          label: "Decision",
          type: "select",
          options: [
            { value: "APPROVED", label: "Approve" },
            { value: "REJECTED", label: "Reject" },
          ],
          required: true,
        },
        { name: "comment", label: "Comment", type: "textarea", span: 2 },
      ],
    },
    {
      label: "Send to supplier",
      path: (row) => `/purchase-orders/${row.id}/send`,
      permission: "procurement:update",
      when: (row) => row.status === "APPROVED",
      bodyFields: [{ name: "comment", label: "Note", type: "textarea", span: 2 }],
    },
    {
      label: "Cancel",
      path: (row) => `/purchase-orders/${row.id}/cancel`,
      permission: "procurement:update",
      when: (row) => !["RECEIVED", "CANCELLED", "CLOSED"].includes(row.status),
      variant: "destructive",
      bodyFields: [{ name: "comment", label: "Reason", type: "textarea", span: 2 }],
      confirm: "Cancel this purchase order?",
    },
  ],
};

export const purchaseOrderDetail: DetailConfig = {
  id: "purchase-orders",
  endpoint: "/purchase-orders",
  permission: "procurement:read",
  backHref: "/procurement/purchase-orders",
  backLabel: "Purchase orders",
  title: (row) => row.code,
  subtitle: (row) => `${text(row, "supplier.name")} · ${text(row, "plant.name")}`,
  badge: (row) => row.status,
  actions: purchaseOrdersConfig.rowActions,
  sections: [
    {
      title: "Purchase order",
      fields: [
        { label: "Code", value: (row) => <span className="font-mono">{text(row, "code")}</span> },
        { label: "Status", value: (row) => <StatusBadge value={row.status} /> },
        { label: "Supplier", value: (row) => text(row, "supplier.name") },
        { label: "Plant", value: (row) => text(row, "plant.name") },
        { label: "Requisition", value: (row) => text(row, "requisition.code") },
        { label: "Order date", value: (row) => formatDate(row.orderDate) },
        { label: "Expected date", value: (row) => formatDate(row.expectedDate) },
        { label: "Total", value: (row) => formatMoney(row.totalAmount, row.currency ?? "USD") },
        { label: "Currency", value: (row) => text(row, "currency") },
      ],
    },
  ],
  render: PurchaseOrderLines,
};
