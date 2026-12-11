"use client";

import * as React from "react";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatNumber } from "@/lib/format";
import { text } from "@/lib/rows";
import {
  OUTAGE_STATUSES,
  OUTAGE_TYPES,
  SEVERITIES,
  SHIFT_ASSIGNMENT_STATUSES,
  UNIT_STATUSES,
  YES_NO,
} from "@/config/options";
import type { ResourceConfig } from "../types";

const generationSources = [
  { value: "MANUAL", label: "Manual" },
  { value: "SCADA", label: "SCADA" },
  { value: "ESTIMATED", label: "Estimated" },
];

export const shiftDefinitionsConfig: ResourceConfig = {
  id: "shift-definitions",
  title: "Shift definitions",
  description: "Named shift windows used for assignments and handover logs.",
  endpoint: "/shift-definitions",
  permission: "shift:read",
  createPermission: "shift:create",
  createTitle: "Shift definition",
  plantScoped: true,
  paginated: false,
  searchParam: false,
  columns: [
    { key: "code", header: "Code", render: (row) => <span className="font-mono text-xs">{text(row, "code")}</span> },
    { key: "name", header: "Shift" },
    { key: "startTime", header: "Starts" },
    { key: "endTime", header: "Ends" },
    {
      key: "isActive",
      header: "Active",
      render: (row) => (row.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="slate">Inactive</Badge>),
    },
  ],
  createFields: [
    { name: "plantId", label: "Plant", type: "lookup", lookup: "plants", required: true },
    { name: "code", label: "Shift code", required: true, placeholder: "A" },
    { name: "name", label: "Shift name", required: true, placeholder: "Morning" },
    { name: "startTime", label: "Start time", required: true, placeholder: "06:00" },
    { name: "endTime", label: "End time", required: true, placeholder: "14:00" },
    { name: "isActive", label: "Active", type: "checkbox", defaultValue: true, span: 2 },
  ],
};

export const shiftAssignmentsConfig: ResourceConfig = {
  id: "shift-assignments",
  title: "Shift assignments",
  description: "Who is rostered on each shift and their confirmation state.",
  endpoint: "/shift-assignments",
  permission: "shift:read",
  createPermission: "shift:assign",
  createTitle: "Shift assignment",
  plantScoped: true,
  filters: [{ name: "status", label: "Status", options: SHIFT_ASSIGNMENT_STATUSES }],
  columns: [
    {
      key: "date",
      header: "Date",
      render: (row) => formatDate(row.date, "dd MMM yyyy"),
    },
    {
      key: "shiftDefinition.name",
      header: "Shift",
      render: (row) => (
        <div>
          <p className="font-medium">{text(row, "shiftDefinition.name")}</p>
          <p className="text-[10px] text-muted-foreground">
            {text(row, "shiftDefinition.startTime")}–{text(row, "shiftDefinition.endTime")}
          </p>
        </div>
      ),
    },
    {
      key: "user",
      header: "Assignee",
      render: (row) => (
        <div>
          <p className="font-medium">
            {text(row, "user.firstName")} {text(row, "user.lastName")}
          </p>
          <p className="text-[10px] text-muted-foreground">{text(row, "user.email")}</p>
        </div>
      ),
    },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    { key: "notes", header: "Notes", render: (row) => text(row, "notes") },
  ],
  createFields: [
    { name: "plantId", label: "Plant", type: "lookup", lookup: "plants", required: true },
    {
      name: "shiftDefinitionId",
      label: "Shift",
      type: "lookup",
      lookup: "shiftDefinitions",
      required: true,
      span: 2,
    },
    { name: "userId", label: "Assignee", type: "lookup", lookup: "users", required: true, span: 2 },
    { name: "date", label: "Date", type: "date", required: true },
    { name: "notes", label: "Notes", type: "textarea", span: 2 },
  ],
  rowActions: [
    {
      label: "Delete assignment",
      method: "DELETE",
      permission: "shift:update",
      path: (row) => `/shift-assignments/${row.id}`,
      confirm: "Remove this shift assignment?",
      variant: "destructive",
    },
  ],
};

export const shiftLogsConfig: ResourceConfig = {
  id: "shift-logs",
  title: "Shift logs",
  description: "Shift summaries, handover notes and unresolved issues.",
  endpoint: "/shift-logs",
  permission: "shift:read",
  createPermission: "shift:create",
  createTitle: "Shift log",
  plantScoped: true,
  columns: [
    { key: "shiftDate", header: "Date", render: (row) => formatDate(row.shiftDate, "dd MMM yyyy") },
    {
      key: "shiftDefinition.name",
      header: "Shift",
      render: (row) => (
        <div>
          <p className="font-medium">{text(row, "shiftDefinition.name")}</p>
          <p className="text-[10px] text-muted-foreground">{text(row, "unit.code")}</p>
        </div>
      ),
    },
    {
      key: "summary",
      header: "Summary",
      render: (row) => <p className="max-w-md truncate text-xs">{text(row, "summary")}</p>,
    },
    {
      key: "unresolvedIssues",
      header: "Open issues",
      render: (row) => (row.unresolvedIssues ? <Badge tone="amber">Open</Badge> : <Badge tone="slate">None</Badge>),
    },
    { key: "createdAt", header: "Logged", render: (row) => formatDate(row.createdAt, "dd MMM HH:mm") },
  ],
  createFields: [
    { name: "plantId", label: "Plant", type: "lookup", lookup: "plants", required: true },
    {
      name: "shiftDefinitionId",
      label: "Shift",
      type: "lookup",
      lookup: "shiftDefinitions",
      required: true,
    },
    { name: "unitId", label: "Unit", type: "lookup", lookup: "units" },
    { name: "shiftDate", label: "Shift date", type: "date", required: true },
    { name: "operatorId", label: "Operator", type: "lookup", lookup: "users" },
    { name: "summary", label: "Summary", type: "textarea", required: true, span: 2 },
    { name: "handoverNotes", label: "Handover notes", type: "textarea", span: 2 },
    { name: "unresolvedIssues", label: "Unresolved issues", type: "textarea", span: 2 },
  ],
};

export const generationConfig: ResourceConfig = {
  id: "generation",
  title: "Generation records",
  description: "Interval generation readings awaiting or holding verification.",
  endpoint: "/generation",
  permission: "generation:read",
  createPermission: "generation:create",
  createTitle: "Generation record",
  plantScoped: true,
  filters: [{ name: "verified", label: "Verified", options: YES_NO }],
  columns: [
    {
      key: "intervalStart",
      header: "Interval",
      render: (row) => (
        <div>
          <p className="font-medium">{formatDate(row.intervalStart, "dd MMM yyyy HH:mm")}</p>
          <p className="text-[10px] text-muted-foreground">to {formatDate(row.intervalEnd, "dd MMM HH:mm")}</p>
        </div>
      ),
    },
    { key: "unit.code", header: "Unit", render: (row) => text(row, "unit.code") },
    { key: "grossMwh", header: "Gross MWh", align: "right", render: (row) => formatNumber(row.grossMwh, 3) },
    { key: "netMwh", header: "Net MWh", align: "right", render: (row) => formatNumber(row.netMwh, 3) },
    { key: "source", header: "Source", render: (row) => <Badge tone="violet">{text(row, "source")}</Badge> },
    {
      key: "verifiedAt",
      header: "Verification",
      render: (row) =>
        row.verifiedAt ? <Badge tone="green">Verified</Badge> : <Badge tone="amber">Pending</Badge>,
    },
  ],
  createFields: [
    { name: "plantId", label: "Plant", type: "lookup", lookup: "plants", required: true },
    { name: "unitId", label: "Unit", type: "lookup", lookup: "units", required: true },
    { name: "source", label: "Source", type: "select", options: generationSources, defaultValue: "MANUAL" },
    { name: "intervalStart", label: "Interval start", type: "datetime", required: true },
    { name: "intervalEnd", label: "Interval end", type: "datetime", required: true },
    { name: "grossMwh", label: "Gross MWh", type: "number", required: true, step: 0.001 },
    { name: "netMwh", label: "Net MWh", type: "number", required: true, step: 0.001 },
    { name: "notes", label: "Notes", type: "textarea", span: 2 },
  ],
  rowActions: [
    {
      label: "Verify record",
      permission: "generation:verify",
      path: (row) => `/generation/${row.id}/verify`,
      bodyFields: [{ name: "notes", label: "Verification note", type: "textarea", span: 2 }],
      when: (row) => !row.verifiedAt,
      successMessage: "Generation record verified",
      variant: "default",
    },
  ],
};

export const outagesConfig: ResourceConfig = {
  id: "outages",
  title: "Outages",
  description: "Planned, forced and emergency unit outages with resolution tracking.",
  endpoint: "/outages",
  permission: "outage:read",
  createPermission: "outage:create",
  createTitle: "Outage",
  plantScoped: true,
  filters: [
    { name: "status", label: "Status", options: OUTAGE_STATUSES },
    { name: "type", label: "Type", options: OUTAGE_TYPES },
  ],
  columns: [
    {
      key: "plannedStart",
      header: "Window",
      render: (row) => (
        <div>
          <p className="font-medium">{formatDate(row.plannedStart, "dd MMM yyyy HH:mm")}</p>
          <p className="text-[10px] text-muted-foreground">→ {formatDate(row.plannedEnd, "dd MMM HH:mm")}</p>
        </div>
      ),
    },
    { key: "unit.code", header: "Unit", render: (row) => text(row, "unit.code") },
    { key: "type", header: "Type", render: (row) => <StatusBadge value={row.type} /> },
    { key: "reason", header: "Reason", render: (row) => <span className="line-clamp-2 max-w-md text-xs">{text(row, "reason")}</span> },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
  ],
  createFields: [
    { name: "plantId", label: "Plant", type: "lookup", lookup: "plants", required: true },
    { name: "unitId", label: "Unit", type: "lookup", lookup: "units", required: true },
    { name: "type", label: "Outage type", type: "select", options: OUTAGE_TYPES, required: true },
    { name: "plannedStart", label: "Planned start", type: "datetime", required: true },
    { name: "plannedEnd", label: "Planned end", type: "datetime" },
    { name: "actualStart", label: "Actual start", type: "datetime" },
    { name: "reason", label: "Reason", type: "textarea", required: true, span: 2 },
  ],
  rowActions: [
    {
      label: "Update status",
      method: "PATCH",
      permission: "outage:update",
      path: (row) => `/outages/${row.id}`,
      bodyFields: [
        { name: "status", label: "Status", type: "select", options: OUTAGE_STATUSES, required: true },
        { name: "actualEnd", label: "Actual end", type: "datetime" },
      ],
      bodyDefaults: { status: "RESOLVED" },
    },
  ],
};

export const operationalEventsConfig: ResourceConfig = {
  id: "operational-events",
  title: "Operational events",
  description: "Notable plant events reported by shift teams.",
  endpoint: "/operational-events",
  permission: "operation:read",
  createPermission: "operation:create",
  createTitle: "Event",
  plantScoped: true,
  filters: [{ name: "severity", label: "Severity", options: SEVERITIES }],
  columns: [
    { key: "occurredAt", header: "Occurred", render: (row) => formatDate(row.occurredAt, "dd MMM yyyy HH:mm") },
    {
      key: "title",
      header: "Event",
      render: (row) => (
        <div>
          <p className="font-medium">{text(row, "title")}</p>
          <p className="text-[10px] text-muted-foreground">
            {text(row, "type")} · {text(row, "unit.code")}
          </p>
        </div>
      ),
    },
    { key: "severity", header: "Severity", render: (row) => <StatusBadge value={row.severity} /> },
    {
      key: "resolvedAt",
      header: "State",
      render: (row) => (row.resolvedAt ? <Badge tone="green">Resolved</Badge> : <Badge tone="amber">Open</Badge>),
    },
  ],
  createFields: [
    { name: "plantId", label: "Plant", type: "lookup", lookup: "plants", required: true },
    { name: "unitId", label: "Unit", type: "lookup", lookup: "units" },
    { name: "type", label: "Event type", required: true, placeholder: "Trip, alarm, abnormal reading…" },
    { name: "severity", label: "Severity", type: "select", options: SEVERITIES, defaultValue: "MEDIUM" },
    { name: "occurredAt", label: "Occurred at", type: "datetime", required: true },
    { name: "title", label: "Title", required: true, span: 2 },
    { name: "description", label: "Description", type: "textarea", required: true, span: 2 },
  ],
  rowActions: [
    {
      label: "Resolve event",
      method: "PATCH",
      permission: "operation:update",
      path: (row) => `/operational-events/${row.id}`,
      bodyFields: [{ name: "resolvedAt", label: "Resolved at", type: "datetime", required: true }],
      when: (row) => !row.resolvedAt,
    },
  ],
};

export const unitStatusConfig: ResourceConfig = {
  id: "unit-status-events",
  title: "Unit status history",
  description: "Timeline of unit state changes with reported reasons.",
  endpoint: "/unit-status-events",
  permission: "unit:read",
  createPermission: "unit:update",
  createTitle: "Status change",
  plantScoped: true,
  columns: [
    { key: "startedAt", header: "Started", render: (row) => formatDate(row.startedAt, "dd MMM yyyy HH:mm") },
    { key: "unit.code", header: "Unit", render: (row) => `${text(row, "unit.code")} ${text(row, "unit.name")}` },
    { key: "previousStatus", header: "From", render: (row) => <StatusBadge value={row.previousStatus} /> },
    { key: "status", header: "To", render: (row) => <StatusBadge value={row.status} /> },
    { key: "endedAt", header: "Ended", render: (row) => (row.endedAt ? formatDate(row.endedAt, "dd MMM HH:mm") : "Current") },
    { key: "reason", header: "Reason", render: (row) => text(row, "reason") },
  ],
  createFields: [
    { name: "unitId", label: "Unit", type: "lookup", lookup: "units", required: true },
    { name: "status", label: "New status", type: "select", options: UNIT_STATUSES, required: true },
    { name: "startedAt", label: "Effective from", type: "datetime", required: true },
    { name: "reason", label: "Reason", type: "textarea", span: 2 },
  ],
};
