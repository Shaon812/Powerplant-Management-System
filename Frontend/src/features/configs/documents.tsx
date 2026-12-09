"use client";

import * as React from "react";
import { StatusBadge } from "@/components/status-badge";
import { formatBytes, formatDate, formatNumber } from "@/lib/format";
import { text } from "@/lib/rows";
import { DOCUMENT_STATUSES } from "@/config/options";
import type { DetailConfig, ResourceConfig } from "../types";
import { DocumentPanel } from "../components/document-panel";

export const documentCategoriesConfig: ResourceConfig = {
  id: "document-categories",
  title: "Document categories",
  description: "Classification tree for controlled documents.",
  endpoint: "/document-categories",
  permission: "document:read",
  createPermission: "document:create",
  createTitle: "Category",
  plantScoped: false,
  paginated: false,
  searchParam: false,
  columns: [
    { key: "code", header: "Code", render: (row) => <span className="font-mono text-xs">{text(row, "code")}</span> },
    { key: "name", header: "Category" },
    {
      key: "children",
      header: "Sub-categories",
      align: "right",
      render: (row) => formatNumber(Array.isArray(row.children) ? row.children.length : 0, 0),
    },
    {
      key: "_count.documents",
      header: "Documents",
      align: "right",
      render: (row) => formatNumber(row._count?.documents ?? 0, 0),
    },
  ],
  createFields: [
    { name: "code", label: "Category code", required: true },
    { name: "name", label: "Category name", required: true },
    { name: "parentId", label: "Parent category", type: "lookup", lookup: "documentCategories" },
  ],
};

export const documentsConfig: ResourceConfig = {
  id: "documents",
  title: "Documents",
  description: "Controlled documents, revisions and approval state.",
  endpoint: "/documents",
  permission: "document:read",
  createPermission: "document:create",
  createTitle: "Document",
  plantScoped: false,
  rowHref: (row) => `/documents/${row.id}`,
  filters: [{ name: "status", label: "Status", options: DOCUMENT_STATUSES }],
  columns: [
    { key: "code", header: "Code", render: (row) => <span className="font-mono text-xs">{text(row, "code")}</span> },
    {
      key: "title",
      header: "Document",
      render: (row) => (
        <div>
          <p className="max-w-[280px] truncate font-medium">{text(row, "title")}</p>
          <p className="text-[10px] text-muted-foreground">{text(row, "category.name")}</p>
        </div>
      ),
    },
    { key: "version", header: "Version", align: "center", render: (row) => `v${row.version}` },
    { key: "sizeBytes", header: "Size", align: "right", render: (row) => formatBytes(row.sizeBytes) },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    { key: "expiresAt", header: "Expires", render: (row) => formatDate(row.expiresAt) },
    { key: "updatedAt", header: "Updated", render: (row) => formatDate(row.updatedAt, "dd MMM yyyy") },
  ],
};

export const documentDetail: DetailConfig = {
  id: "documents",
  endpoint: "/documents",
  permission: "document:read",
  backHref: "/documents",
  backLabel: "Documents",
  title: (row) => row.title,
  subtitle: (row) =>
    `${text(row, "code")} · v${row.version} · ${formatBytes(row.sizeBytes)} · ${text(row, "fileName")}`,
  badge: (row) => row.status,
  actions: [
    {
      label: "Approve",
      path: (row) => `/documents/${row.id}/decision`,
      method: "POST",
      permission: "document:approve",
      when: (row) => row.status === "PENDING_APPROVAL",
      body: { decision: "APPROVED" },
      successMessage: "Document approved",
      variant: "default",
    },
    {
      label: "Reject",
      path: (row) => `/documents/${row.id}/decision`,
      permission: "document:approve",
      when: (row) => row.status === "PENDING_APPROVAL",
      bodyFields: [{ name: "comment", label: "Rejection comment", type: "textarea", required: true, span: 2 }],
      body: { decision: "REJECTED" },
      variant: "destructive",
      confirm: "Reject this document?",
    },
    {
      label: "Archive",
      method: "DELETE",
      path: (row) => `/documents/${row.id}`,
      permission: "document:update",
      confirm: "Archive this document? Archived documents cannot be edited.",
      variant: "destructive",
    },
  ],
  sections: [
    {
      title: "Document",
      fields: [
        { label: "Code", value: (row) => <span className="font-mono">{text(row, "code")}</span> },
        { label: "Category", value: (row) => text(row, "category.name") },
        { label: "Status", value: (row) => <StatusBadge value={row.status} /> },
        { label: "Version", value: (row) => `v${row.version}` },
        { label: "File name", value: (row) => text(row, "fileName") },
        { label: "MIME type", value: (row) => text(row, "mimeType") },
        { label: "Size", value: (row) => formatBytes(row.sizeBytes) },
        { label: "Expires", value: (row) => formatDate(row.expiresAt) },
        { label: "Approved", value: (row) => (row.approvedAt ? formatDate(row.approvedAt, "dd MMM yyyy HH:mm") : "—") },
        { label: "Created", value: (row) => formatDate(row.createdAt, "dd MMM yyyy HH:mm") },
        { label: "Description", value: (row) => text(row, "description"), span: 2 },
      ],
    },
  ],
  editPermission: "document:update",
  editFields: [
    { name: "title", label: "Title", required: true, span: 2 },
    { name: "categoryId", label: "Category", type: "lookup", lookup: "documentCategories" },
    { name: "expiresAt", label: "Expires on", type: "date" },
    { name: "description", label: "Description", type: "textarea", span: 2 },
  ],
  render: DocumentPanel,
};
