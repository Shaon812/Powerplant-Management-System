"use client";

import * as React from "react";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { text } from "@/lib/rows";
import {
  CRITICALITIES,
  MAINTENANCE_TYPES,
  PRIORITIES,
  SEVERITIES,
  WORK_ORDER_STATUSES,
} from "@/config/options";
import type { DetailConfig, ResourceConfig } from "../types";
import { WorkOrderDetail } from "../components/work-order-detail";

export const workOrdersConfig: ResourceConfig = {
  id: "work-orders",
  title: "Work orders",
  description: "Maintenance work from request through approval, execution and closure.",
  endpoint: "/work-orders",
  permission: "work_order:read",
  createPermission: "work_order:create",
  createTitle: "Work order",
  plantScoped: true,
  rowHref: (row) => `/maintenance/work-orders/${row.id}`,
  filters: [
    { name: "status", label: "Status", options: WORK_ORDER_STATUSES },
    { name: "priority", label: "Priority", options: PRIORITIES },
    { name: "type", label: "Type", options: MAINTENANCE_TYPES },
  ],
  columns: [
    {
      key: "code",
      header: "Work order",
      render: (row) => (
        <div>
          <p className="font-mono text-[10px] text-muted-foreground">{text(row, "code")}</p>
          <p className="max-w-[260px] truncate font-medium">{text(row, "title")}</p>
        </div>
      ),
    },
    {
      key: "asset",
      header: "Asset",
      render: (row) => (
        <div>
          <p className="text-xs">{text(row, "equipment.name")}</p>
          <p className="text-[10px] text-muted-foreground">
            {text(row, "plant.code")} · {text(row, "unit.code")}
          </p>
        </div>
      ),
    },
    { key: "type", header: "Type", render: (row) => <Badge tone="blue">{text(row, "type")}</Badge> },
    { key: "priority", header: "Priority", render: (row) => <StatusBadge value={row.priority} /> },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    { key: "plannedEnd", header: "Planned end", render: (row) => formatDate(row.plannedEnd, "dd MMM yyyy") },
    {
      key: "assignedToId",
      header: "Assignee",
      render: (row) => (row.assignedToId ? <Badge tone="violet">Assigned</Badge> : <Badge tone="slate">Unassigned</Badge>),
    },
  ],
  createFields: [
    { name: "plantId", label: "Plant", type: "lookup", lookup: "plants", required: true },
    { name: "unitId", label: "Unit", type: "lookup", lookup: "units" },
    { name: "equipmentId", label: "Equipment", type: "lookup", lookup: "equipment" },
    { name: "maintenancePlanId", label: "Maintenance plan", type: "lookup", lookup: "maintenancePlans" },
    { name: "type", label: "Type", type: "select", options: MAINTENANCE_TYPES, required: true },
    { name: "priority", label: "Priority", type: "select", options: PRIORITIES, defaultValue: "MEDIUM" },
    { name: "plannedStart", label: "Planned start", type: "datetime" },
    { name: "plannedEnd", label: "Planned end", type: "datetime" },
    { name: "estimatedCost", label: "Estimated cost", type: "number" },
    { name: "title", label: "Title", required: true, span: 2 },
    { name: "description", label: "Description", type: "textarea", required: true, span: 2 },
    { name: "safetyNotes", label: "Safety notes", type: "textarea", span: 2 },
    {
      name: "tasks",
      label: "Tasks",
      type: "repeater",
      span: 2,
      itemLabel: "Task",
      addLabel: "Add task",
      itemFields: [
        {
          name: "description",
          label: "Task description",
          required: true,
          span: 2,
          placeholder: "Inspect bearings",
        },
        { name: "estimatedHours", label: "Estimated hours", type: "number", min: 0 },
      ],
    },
    {
      name: "checklist",
      label: "Safety checklist",
      type: "stringlist",
      span: 2,
      itemLabel: "Checklist item",
      addLabel: "Add checklist item",
      help: "Add each safety check as a separate item.",
    },
    { name: "submitForApproval", label: "Submit for approval immediately", type: "checkbox", span: 2 },
  ],
  rowActions: [
    {
      label: "Assign",
      path: (row) => `/work-orders/${row.id}/assign`,
      permission: "work_order:assign",
      when: (row) => ["APPROVED", "IN_PROGRESS", "ON_HOLD", "REOPENED"].includes(row.status),
      bodyFields: [
        { name: "assignedToId", label: "Assign to", type: "lookup", lookup: "users", required: true, span: 2 },
        { name: "role", label: "Role on job", placeholder: "Technician, supervisor…" },
        { name: "comment", label: "Comment", type: "textarea", span: 2 },
      ],
      successMessage: "Work order assigned",
    },
    {
      label: "Submit for approval",
      path: (row) => `/work-orders/${row.id}/submit`,
      permission: "work_order:update",
      when: (row) => row.status === "DRAFT",
    },
    {
      label: "Decision",
      path: (row) => `/work-orders/${row.id}/decision`,
      permission: "work_order:approve",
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
      successMessage: "Decision recorded",
    },
    {
      label: "Start work",
      path: (row) => `/work-orders/${row.id}/start`,
      permission: "work_order:execute",
      when: (row) => row.status === "APPROVED",
    },
    {
      label: "Put on hold",
      path: (row) => `/work-orders/${row.id}/hold`,
      permission: "work_order:execute",
      when: (row) => row.status === "IN_PROGRESS",
      bodyFields: [{ name: "comment", label: "Reason", type: "textarea", span: 2 }],
    },
    {
      label: "Complete work",
      path: (row) => `/work-orders/${row.id}/complete`,
      permission: "work_order:execute",
      when: (row) => ["IN_PROGRESS", "ON_HOLD"].includes(row.status),
      bodyFields: [
        { name: "completionNotes", label: "Completion notes", type: "textarea", span: 2 },
        { name: "actualCost", label: "Actual cost", type: "number" },
        { name: "downtimeMinutes", label: "Downtime (minutes)", type: "number" },
      ],
    },
    {
      label: "Verify & close",
      path: (row) => `/work-orders/${row.id}/close`,
      permission: "work_order:close",
      when: (row) => row.status === "PENDING_VERIFICATION",
      bodyFields: [{ name: "comment", label: "Closure comment", type: "textarea", span: 2 }],
      variant: "default",
    },
    {
      label: "Cancel work order",
      path: (row) => `/work-orders/${row.id}/cancel`,
      permission: "work_order:update",
      when: (row) => !["CLOSED", "CANCELLED"].includes(row.status),
      bodyFields: [{ name: "comment", label: "Cancellation reason", type: "textarea", required: true, span: 2 }],
      variant: "destructive",
      confirm: "Cancel this work order?",
    },
  ],
  emptyTitle: "No work orders",
  emptyDescription: "Raise a work order to start the maintenance lifecycle.",
};

export const workOrderDetail: DetailConfig = {
  id: "work-orders",
  endpoint: "/work-orders",
  permission: "work_order:read",
  backHref: "/maintenance/work-orders",
  backLabel: "Work orders",
  title: (row) => row.title,
  subtitle: (row) =>
    `${text(row, "code")} · ${text(row, "plant.name")}${row.unit?.code ? ` · ${text(row, "unit.code")}` : ""}${
      row.equipment?.name ? ` · ${text(row, "equipment.name")}` : ""
    }`,
  badge: (row) => row.status,
  actions: workOrdersConfig.rowActions,
  sections: [
    {
      title: "Work order",
      fields: [
        { label: "Code", value: (row) => <span className="font-mono">{text(row, "code")}</span> },
        { label: "Type", value: (row) => text(row, "type") },
        { label: "Priority", value: (row) => <StatusBadge value={row.priority} /> },
        { label: "Status", value: (row) => <StatusBadge value={row.status} /> },
        { label: "Equipment", value: (row) => text(row, "equipment.name") },
        { label: "Maintenance plan", value: (row) => text(row, "maintenancePlan.name") },
        { label: "Planned start", value: (row) => formatDate(row.plannedStart, "dd MMM yyyy HH:mm") },
        { label: "Planned end", value: (row) => formatDate(row.plannedEnd, "dd MMM yyyy HH:mm") },
        { label: "Actual start", value: (row) => formatDate(row.actualStart, "dd MMM yyyy HH:mm") },
        { label: "Actual end", value: (row) => formatDate(row.actualEnd, "dd MMM yyyy HH:mm") },
        { label: "Downtime", value: (row) => (row.downtimeMinutes != null ? `${formatNumber(row.downtimeMinutes, 0)} min` : "—") },
        { label: "Estimated cost", value: (row) => formatMoney(row.estimatedCost) },
        { label: "Actual cost", value: (row) => formatMoney(row.actualCost) },
        { label: "Rejection reason", value: (row) => text(row, "rejectionReason") },
        { label: "Description", value: (row) => text(row, "description"), span: 2 },
        { label: "Safety notes", value: (row) => text(row, "safetyNotes"), span: 2 },
        { label: "Completion notes", value: (row) => text(row, "completionNotes"), span: 2 },
      ],
    },
  ],
  editPermission: "work_order:update",
  editFields: [
    { name: "title", label: "Title", required: true, span: 2 },
    { name: "description", label: "Description", type: "textarea", span: 2 },
    { name: "type", label: "Type", type: "select", options: MAINTENANCE_TYPES },
    { name: "priority", label: "Priority", type: "select", options: PRIORITIES },
    { name: "plannedStart", label: "Planned start", type: "datetime" },
    { name: "plannedEnd", label: "Planned end", type: "datetime" },
    { name: "estimatedCost", label: "Estimated cost", type: "number" },
    { name: "safetyNotes", label: "Safety notes", type: "textarea", span: 2 },
  ],
  render: WorkOrderDetail,
};

export const maintenancePlansConfig: ResourceConfig = {
  id: "maintenance-plans",
  title: "Maintenance plans",
  description: "Preventive schedules and the tasks they generate.",
  endpoint: "/maintenance-plans",
  permission: "maintenance_plan:read",
  createPermission: "maintenance_plan:create",
  createTitle: "Maintenance plan",
  plantScoped: true,
  filters: [
    { name: "type", label: "Type", options: MAINTENANCE_TYPES },
    {
      name: "isActive",
      label: "Active",
      options: [
        { value: "true", label: "Active" },
        { value: "false", label: "Inactive" },
      ],
    },
  ],
  columns: [
    { key: "code", header: "Code", render: (row) => <span className="font-mono text-xs">{text(row, "code")}</span> },
    {
      key: "name",
      header: "Plan",
      render: (row) => (
        <div>
          <p className="font-medium">{text(row, "name")}</p>
          <p className="text-[10px] text-muted-foreground">{text(row, "equipment.name")}</p>
        </div>
      ),
    },
    { key: "type", header: "Type", render: (row) => <Badge tone="blue">{text(row, "type")}</Badge> },
    {
      key: "frequencyDays",
      header: "Frequency",
      render: (row) => (row.frequencyDays ? `Every ${row.frequencyDays} days` : "—"),
    },
    { key: "nextDueAt", header: "Next due", render: (row) => formatDate(row.nextDueAt) },
    {
      key: "isActive",
      header: "State",
      render: (row) => (row.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="slate">Inactive</Badge>),
    },
    {
      key: "_count.workOrders",
      header: "Work orders",
      align: "right",
      render: (row) => formatNumber(row._count?.workOrders ?? 0, 0),
    },
  ],
  createFields: [
    { name: "equipmentId", label: "Equipment", type: "lookup", lookup: "equipment", required: true, span: 2 },
    { name: "code", label: "Plan code", required: true },
    { name: "name", label: "Plan name", required: true },
    { name: "type", label: "Type", type: "select", options: MAINTENANCE_TYPES, required: true },
    { name: "frequencyDays", label: "Frequency (days)", type: "number" },
    { name: "lastPerformedAt", label: "Last performed", type: "date" },
    { name: "nextDueAt", label: "Next due", type: "date" },
    {
      name: "tasks",
      label: "Plan tasks",
      type: "repeater",
      span: 2,
      itemLabel: "Task",
      addLabel: "Add task",
      itemFields: [
        {
          name: "description",
          label: "Task description",
          required: true,
          span: 2,
          placeholder: "Lubricate bearings",
        },
        { name: "estimatedHours", label: "Estimated hours", type: "number", min: 0 },
      ],
    },
    { name: "isActive", label: "Active", type: "checkbox", defaultValue: true, span: 2 },
  ],
};

export const failuresConfig: ResourceConfig = {
  id: "equipment-failures",
  title: "Equipment failures",
  description: "Failure events, root causes and corrective actions.",
  endpoint: "/equipment-failures",
  permission: "equipment:read",
  createPermission: "equipment:update",
  createTitle: "Failure",
  plantScoped: true,
  filters: [{ name: "severity", label: "Severity", options: SEVERITIES }],
  columns: [
    { key: "occurredAt", header: "Occurred", render: (row) => formatDate(row.occurredAt, "dd MMM yyyy HH:mm") },
    {
      key: "equipment.name",
      header: "Equipment",
      render: (row) => (
        <div>
          <p className="font-medium">{text(row, "equipment.name")}</p>
          <p className="text-[10px] text-muted-foreground">{text(row, "equipment.code")}</p>
        </div>
      ),
    },
    { key: "severity", header: "Severity", render: (row) => <StatusBadge value={row.severity} /> },
    { key: "description", header: "Description", render: (row) => <span className="line-clamp-2 max-w-sm text-xs">{text(row, "description")}</span> },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    { key: "workOrder.code", header: "Work order", render: (row) => text(row, "workOrder.code") },
  ],
  createFields: [
    { name: "equipmentId", label: "Equipment", type: "lookup", lookup: "equipment", required: true, span: 2 },
    { name: "workOrderId", label: "Linked work order", type: "lookup", lookup: "workOrders" },
    { name: "occurredAt", label: "Occurred at", type: "datetime", required: true },
    { name: "severity", label: "Severity", type: "select", options: SEVERITIES, required: true },
    { name: "description", label: "Description", type: "textarea", required: true, span: 2 },
    { name: "rootCause", label: "Root cause", type: "textarea", span: 2 },
    { name: "correctiveAction", label: "Corrective action", type: "textarea", span: 2 },
  ],
};

export const inspectionsConfig: ResourceConfig = {
  id: "inspections",
  title: "Inspections",
  description: "Scheduled equipment inspections and findings.",
  endpoint: "/inspections",
  permission: "equipment:read",
  createPermission: "equipment:update",
  createTitle: "Inspection",
  plantScoped: true,
  columns: [
    { key: "scheduledAt", header: "Scheduled", render: (row) => formatDate(row.scheduledAt, "dd MMM yyyy HH:mm") },
    {
      key: "equipment.name",
      header: "Equipment",
      render: (row) => (
        <div>
          <p className="font-medium">{text(row, "equipment.name")}</p>
          <p className="text-[10px] text-muted-foreground">{text(row, "type")}</p>
        </div>
      ),
    },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    { key: "completedAt", header: "Completed", render: (row) => formatDate(row.completedAt, "dd MMM HH:mm") },
    {
      key: "findings",
      header: "Findings",
      render: (row) => (
        <span className="text-xs text-muted-foreground">
          {Array.isArray(row.findings) ? `${row.findings.length} finding${row.findings.length === 1 ? "" : "s"}` : "—"}
        </span>
      ),
    },
  ],
  createFields: [
    { name: "equipmentId", label: "Equipment", type: "lookup", lookup: "equipment", required: true, span: 2 },
    { name: "workOrderId", label: "Linked work order", type: "lookup", lookup: "workOrders" },
    { name: "type", label: "Inspection type", required: true, placeholder: "Routine, vibration, thermography…" },
    { name: "scheduledAt", label: "Scheduled at", type: "datetime", required: true },
    { name: "status", label: "Status", defaultValue: "SCHEDULED" },
    { name: "notes", label: "Notes", type: "textarea", span: 2 },
    {
      name: "findings",
      label: "Findings",
      type: "repeater",
      span: 2,
      itemLabel: "Finding",
      addLabel: "Add finding",
      itemFields: [
        {
          name: "description",
          label: "Finding",
          required: true,
          span: 2,
          placeholder: "Oil leak on bearing housing",
        },
        { name: "severity", label: "Severity", type: "select", options: SEVERITIES, required: true },
        {
          name: "actionRequired",
          label: "Action required",
          span: 2,
          placeholder: "Replace gasket at next shutdown",
        },
      ],
    },
  ],
};

export const criticalityOptions = CRITICALITIES;
