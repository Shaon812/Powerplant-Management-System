"use client";

import * as React from "react";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import { asArray, text } from "@/lib/rows";
import { USER_STATUSES } from "@/config/options";
import type { DetailConfig, ResourceConfig } from "../types";
import type { Row } from "@/lib/types";

const roleCodes = (row: Row): string[] =>
  asArray<Row>(row.roles).map((entry) => String(entry.role?.code ?? entry.code ?? "")).filter(Boolean);

const ROLE_OPTIONS = [
  { value: "SUPER_ADMIN", label: "Super Administrator" },
  { value: "PLANT_MANAGER", label: "Plant Manager" },
  { value: "OPERATIONS_MANAGER", label: "Operations Manager" },
  { value: "SHIFT_SUPERVISOR", label: "Shift Supervisor" },
  { value: "OPERATOR", label: "Operator" },
  { value: "MAINTENANCE_MANAGER", label: "Maintenance Manager" },
  { value: "MAINTENANCE_ENGINEER", label: "Maintenance Engineer" },
  { value: "TECHNICIAN", label: "Technician" },
  { value: "INVENTORY_MANAGER", label: "Inventory Manager" },
  { value: "PROCUREMENT_OFFICER", label: "Procurement Officer" },
  { value: "SAFETY_OFFICER", label: "Safety Officer" },
  { value: "HR_OFFICER", label: "HR Officer" },
  { value: "AUDITOR", label: "Auditor" },
];

export const usersConfig: ResourceConfig = {
  id: "users",
  title: "Users",
  description: "Pre-provisioned accounts, role bundles and plant scope.",
  endpoint: "/users",
  permission: "user:read",
  createPermission: "user:create",
  createTitle: "User",
  plantScoped: false,
  rowHref: (row) => `/admin/users/${row.id}`,
  filters: [{ name: "status", label: "Status", options: USER_STATUSES }],
  columns: [
    {
      key: "name",
      header: "User",
      render: (row) => (
        <div>
          <p className="font-medium">
            {text(row, "firstName")} {text(row, "lastName")}
          </p>
          <p className="text-[10px] text-muted-foreground">{text(row, "email")}</p>
        </div>
      ),
    },
    {
      key: "roles",
      header: "Roles",
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          {roleCodes(row).slice(0, 2).map((code) => (
            <Badge key={code} tone="violet">
              {code}
            </Badge>
          ))}
          {roleCodes(row).length > 2 ? <Badge tone="slate">+{roleCodes(row).length - 2}</Badge> : null}
        </div>
      ),
    },
    {
      key: "plants",
      header: "Plants",
      align: "center",
      render: (row) => (roleCodes(row).includes("SUPER_ADMIN") ? "All" : asArray(row.plants).length),
    },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    { key: "lastLoginAt", header: "Last login", render: (row) => formatDate(row.lastLoginAt, "dd MMM yyyy HH:mm") },
  ],
  createFields: [
    { name: "email", label: "Email", type: "email", required: true, span: 2 },
    { name: "password", label: "Temporary password", type: "password", required: true, span: 2, help: "At least 12 characters with upper, lower, number and symbol." },
    { name: "firstName", label: "First name", required: true },
    { name: "lastName", label: "Last name", required: true },
    { name: "phone", label: "Phone" },
    { name: "employeeNo", label: "Employee number" },
    { name: "departmentId", label: "Department", type: "lookup", lookup: "departments" },
    { name: "status", label: "Status", type: "select", options: USER_STATUSES, defaultValue: "ACTIVE" },
    {
      name: "roleCodes",
      label: "Roles",
      type: "multiselect",
      required: true,
      span: 2,
      options: ROLE_OPTIONS,
      help: "Choose one or more roles. The user receives the combined permissions of every selected role.",
    },
    {
      name: "plantIds",
      label: "Plant access",
      type: "multiselect",
      lookup: "plants",
      span: 2,
      help: "Choose the plants this user can work with. Super administrators always see all plants. Leaving this empty means the user cannot see plant data.",
    },
    { name: "mustChangePassword", label: "Require password change at next login", type: "checkbox", span: 2, defaultValue: true },
  ],
  rowActions: [
    {
      label: "Deactivate user",
      method: "DELETE",
      permission: "user:delete",
      path: (row) => `/users/${row.id}`,
      confirm: "Deactivate this user? Active sessions keep working until they expire.",
      variant: "destructive",
    },
  ],
};

export const userDetail: DetailConfig = {
  id: "users",
  endpoint: "/users",
  permission: "user:read",
  backHref: "/admin/users",
  backLabel: "Users",
  title: (row) => `${text(row, "firstName")} ${text(row, "lastName")}`,
  subtitle: (row) => text(row, "email"),
  badge: (row) => row.status,
  actions: [
    {
      label: "Replace roles",
      method: "PUT",
      permission: "user:update",
      path: (row) => `/users/${row.id}/roles`,
      bodyDefaults: (row) => ({ roleCodes: roleCodes(row) }),
      bodyFields: [
        {
          name: "roleCodes",
          label: "Roles",
          type: "multiselect",
          required: true,
          span: 2,
          options: ROLE_OPTIONS,
          help: "Select every role this user should keep. Replaces the current roles.",
        },
      ],
      successMessage: "Roles updated",
    },
    {
      label: "Replace plant scope",
      method: "PUT",
      permission: "user:update",
      path: (row) => `/users/${row.id}/plants`,
      bodyDefaults: (row) => ({
        plantIds: asArray<Row>(row.plants)
          .map((plant) => String(plant.id ?? ""))
          .filter(Boolean),
      }),
      bodyFields: [
        {
          name: "plantIds",
          label: "Plant access",
          type: "multiselect",
          lookup: "plants",
          span: 2,
          help: "Select every plant this user should keep access to. Replaces the current plant scope.",
        },
      ],
      successMessage: "Plant scope updated",
    },
    {
      label: "Deactivate",
      method: "DELETE",
      permission: "user:delete",
      path: (row) => `/users/${row.id}`,
      confirm: "Deactivate this account?",
      variant: "destructive",
    },
  ],
  sections: [
    {
      title: "Account",
      fields: [
        { label: "Email", value: (row) => text(row, "email") },
        { label: "Employee no.", value: (row) => text(row, "employeeNo") },
        { label: "Phone", value: (row) => text(row, "phone") },
        { label: "Department", value: (row) => text(row, "department.name") },
        { label: "Status", value: (row) => <StatusBadge value={row.status} /> },
        { label: "Last login", value: (row) => formatDate(row.lastLoginAt, "dd MMM yyyy HH:mm") },
        { label: "Created", value: (row) => formatDate(row.createdAt, "dd MMM yyyy HH:mm") },
        { label: "Password change required", value: (row) => (row.mustChangePassword ? "Yes" : "No") },
      ],
    },
    {
      title: "Access",
      fields: [
        {
          label: "Roles",
          span: 2,
          value: (row) => (
            <div className="flex flex-wrap gap-1">
              {roleCodes(row).map((code) => (
                <Badge key={code} tone="violet">
                  {code}
                </Badge>
              ))}
            </div>
          ),
        },
        {
          label: "Plant scope",
          span: 2,
          value: (row) => {
            const access = asArray<Row>(row.plants);
            if (roleCodes(row).includes("SUPER_ADMIN")) return "All plants (super administrator)";
            if (access.length === 0) return "No plant access";
            return (
              <div className="flex flex-wrap gap-1">
                {access.map((entry) => (
                  <Badge key={entry.id ?? entry.plantId} tone="blue">
                    {text(entry, "plant.code", String(entry.code ?? entry.id).slice(0, 8))}
                  </Badge>
                ))}
              </div>
            );
          },
        },
      ],
    },
  ],
  editPermission: "user:update",
  editFields: [
    { name: "firstName", label: "First name", required: true },
    { name: "lastName", label: "Last name", required: true },
    { name: "phone", label: "Phone" },
    { name: "status", label: "Status", type: "select", options: USER_STATUSES },
  ],
};

export const auditLogsConfig: ResourceConfig = {
  id: "audit-logs",
  title: "Audit log",
  description: "Append-only record of security-relevant actions.",
  endpoint: "/audit-logs",
  permission: "audit:read",
  plantScoped: false,
  searchParam: false,
  filters: [
    {
      name: "entityType",
      label: "Entity",
      options: [
        { value: "WorkOrder", label: "Work order" },
        { value: "Equipment", label: "Equipment" },
        { value: "Plant", label: "Plant" },
        { value: "User", label: "User" },
        { value: "Document", label: "Document" },
        { value: "PermitToWork", label: "Permit" },
        { value: "PurchaseOrder", label: "Purchase order" },
        { value: "SafetyIncident", label: "Safety incident" },
      ],
    },
  ],
  columns: [
    { key: "createdAt", header: "When", render: (row) => formatDate(row.createdAt, "dd MMM yyyy HH:mm:ss") },
    { key: "actorEmail", header: "Actor", render: (row) => text(row, "actorEmail") },
    { key: "action", header: "Action", render: (row) => <span className="font-mono text-xs">{text(row, "action")}</span> },
    { key: "entityType", header: "Entity", render: (row) => text(row, "entityType") },
    {
      key: "entityId",
      header: "Entity ID",
      render: (row) => <span className="font-mono text-[10px] text-muted-foreground">{text(row, "entityId")}</span>,
    },
    { key: "requestId", header: "Request", render: (row) => <span className="font-mono text-[10px] text-muted-foreground">{text(row, "requestId")}</span> },
  ],
  emptyTitle: "No audit entries",
  emptyDescription: "Actions such as approvals, deletions and password changes appear here.",
};
