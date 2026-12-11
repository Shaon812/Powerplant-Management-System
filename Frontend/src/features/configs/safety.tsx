"use client";

import * as React from "react";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, formatNumber } from "@/lib/format";
import { asArray, text } from "@/lib/rows";
import {
  CORRECTIVE_ACTION_STATUSES,
  INCIDENT_TYPES,
  PERMIT_STATUSES,
  PERMIT_TYPES,
  RISK_LEVELS,
  SEVERITIES,
} from "@/config/options";
import type { DetailConfig, ResourceConfig } from "../types";
import type { Row } from "@/lib/types";

const incidentStatusOptions = [
  { value: "OPEN", label: "Open" },
  { value: "INVESTIGATING", label: "Investigating" },
  { value: "CLOSED", label: "Closed" },
];

const correctiveActionsList = (items: Row[]) => (
  <div className="space-y-1">
    {items.length === 0 ? <p className="text-xs text-muted-foreground">No corrective actions linked.</p> : null}
    {items.map((item) => (
      <div key={item.id} className="flex flex-wrap items-center gap-2 rounded-md border border-border/70 px-3 py-2 text-xs">
        <span className="min-w-0 flex-1">{text(item, "description")}</span>
        <StatusBadge value={item.status} />
        <span className="text-[10px] text-muted-foreground">due {formatDate(item.dueAt)}</span>
      </div>
    ))}
  </div>
);

export const incidentsConfig: ResourceConfig = {
  id: "safety-incidents",
  title: "Safety incidents",
  description: "Reported incidents with severity, investigation and corrective actions.",
  endpoint: "/safety-incidents",
  permission: "safety:read",
  createPermission: "safety:create",
  createTitle: "Incident",
  plantScoped: true,
  rowHref: (row) => `/safety/incidents/${row.id}`,
  filters: [
    { name: "severity", label: "Severity", options: SEVERITIES },
    { name: "type", label: "Type", options: INCIDENT_TYPES },
    { name: "status", label: "Status", options: incidentStatusOptions },
  ],
  columns: [
    {
      key: "code",
      header: "Incident",
      render: (row) => (
        <div>
          <p className="font-mono text-[10px] text-muted-foreground">{text(row, "code")}</p>
          <p className="max-w-[260px] truncate font-medium">{text(row, "title")}</p>
        </div>
      ),
    },
    { key: "type", header: "Type", render: (row) => <Badge tone="blue">{text(row, "type")}</Badge> },
    { key: "severity", header: "Severity", render: (row) => <StatusBadge value={row.severity} /> },
    { key: "plant.code", header: "Plant", render: (row) => text(row, "plant.code") },
    { key: "occurredAt", header: "Occurred", render: (row) => formatDate(row.occurredAt, "dd MMM yyyy HH:mm") },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
  ],
  createFields: [
    { name: "plantId", label: "Plant", type: "lookup", lookup: "plants", required: true },
    { name: "unitId", label: "Unit", type: "lookup", lookup: "units" },
    { name: "type", label: "Incident type", type: "select", options: INCIDENT_TYPES, required: true },
    { name: "severity", label: "Severity", type: "select", options: SEVERITIES, required: true },
    { name: "occurredAt", label: "Occurred at", type: "datetime", required: true },
    { name: "location", label: "Location" },
    { name: "title", label: "Title", required: true, span: 2 },
    { name: "description", label: "Description", type: "textarea", required: true, span: 2 },
  ],
  rowActions: [
    {
      label: "Close incident",
      path: (row) => `/safety-incidents/${row.id}/close`,
      permission: "safety:approve",
      when: (row) => row.status !== "CLOSED",
      bodyFields: [
        { name: "rootCause", label: "Root cause", type: "textarea", required: true, span: 2 },
        { name: "investigationNotes", label: "Investigation notes", type: "textarea", span: 2 },
      ],
      successMessage: "Incident closed",
    },
  ],
};

export const incidentDetail: DetailConfig = {
  id: "safety-incidents",
  endpoint: "/safety-incidents",
  permission: "safety:read",
  backHref: "/safety/incidents",
  backLabel: "Safety incidents",
  title: (row) => row.title,
  subtitle: (row) => `${text(row, "code")} · ${text(row, "plant.name")} · ${formatDate(row.occurredAt, "dd MMM yyyy HH:mm")}`,
  badge: (row) => row.status,
  actions: incidentsConfig.rowActions,
  sections: [
    {
      title: "Incident",
      fields: [
        { label: "Code", value: (row) => <span className="font-mono">{text(row, "code")}</span> },
        { label: "Type", value: (row) => text(row, "type") },
        { label: "Severity", value: (row) => <StatusBadge value={row.severity} /> },
        { label: "Status", value: (row) => <StatusBadge value={row.status} /> },
        { label: "Plant", value: (row) => text(row, "plant.name") },
        { label: "Unit", value: (row) => text(row, "unit.name") },
        { label: "Location", value: (row) => text(row, "location") },
        { label: "Occurred", value: (row) => formatDate(row.occurredAt, "dd MMM yyyy HH:mm") },
        { label: "Description", value: (row) => text(row, "description"), span: 2 },
        { label: "Root cause", value: (row) => text(row, "rootCause"), span: 2 },
        { label: "Investigation notes", value: (row) => text(row, "investigationNotes"), span: 2 },
      ],
    },
  ],
  render: ({ record }) => (
    <Card>
      <CardHeader>
        <CardTitle>Corrective actions</CardTitle>
      </CardHeader>
      <CardContent>{correctiveActionsList(asArray<Row>(record.correctiveActions))}</CardContent>
    </Card>
  ),
};

export const hazardsConfig: ResourceConfig = {
  id: "hazards",
  title: "Hazards",
  description: "Identified hazards and their mitigation status.",
  endpoint: "/hazards",
  permission: "safety:read",
  createPermission: "safety:create",
  createTitle: "Hazard",
  plantScoped: true,
  rowHref: (row) => `/safety/hazards/${row.id}`,
  filters: [
    { name: "riskLevel", label: "Risk", options: RISK_LEVELS },
    { name: "status", label: "Status", options: incidentStatusOptions },
  ],
  columns: [
    { key: "title", header: "Hazard", render: (row) => <span className="font-medium">{text(row, "title")}</span> },
    { key: "plant.code", header: "Plant", render: (row) => text(row, "plant.code") },
    { key: "riskLevel", header: "Risk", render: (row) => <StatusBadge value={row.riskLevel} /> },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    { key: "identifiedAt", header: "Identified", render: (row) => formatDate(row.identifiedAt) },
  ],
  createFields: [
    { name: "plantId", label: "Plant", type: "lookup", lookup: "plants", required: true },
    { name: "unitId", label: "Unit", type: "lookup", lookup: "units" },
    { name: "riskLevel", label: "Risk level", type: "select", options: RISK_LEVELS, required: true },
    { name: "title", label: "Title", required: true, span: 2 },
    { name: "description", label: "Description", type: "textarea", required: true, span: 2 },
  ],
  rowActions: [
    {
      label: "Close hazard",
      path: (row) => `/hazards/${row.id}/close`,
      permission: "safety:approve",
      when: (row) => row.status !== "CLOSED",
      bodyFields: [{ name: "mitigation", label: "Mitigation applied", type: "textarea", required: true, span: 2 }],
    },
  ],
};

export const hazardDetail: DetailConfig = {
  id: "hazards",
  endpoint: "/hazards",
  permission: "safety:read",
  backHref: "/safety/hazards",
  backLabel: "Hazards",
  title: (row) => row.title,
  subtitle: (row) => `${text(row, "plant.name")} · identified ${formatDate(row.identifiedAt)}`,
  badge: (row) => row.status,
  actions: hazardsConfig.rowActions,
  sections: [
    {
      title: "Hazard",
      fields: [
        { label: "Plant", value: (row) => text(row, "plant.name") },
        { label: "Unit", value: (row) => text(row, "unit.name") },
        { label: "Risk level", value: (row) => <StatusBadge value={row.riskLevel} /> },
        { label: "Status", value: (row) => <StatusBadge value={row.status} /> },
        { label: "Description", value: (row) => text(row, "description"), span: 2 },
        { label: "Mitigation", value: (row) => text(row, "mitigation"), span: 2 },
      ],
    },
  ],
  render: ({ record }) => (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Risk assessments</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          {asArray<Row>(record.riskAssessments).map((assessment) => (
            <div key={assessment.id} className="flex items-center gap-2 rounded-md border border-border/70 px-3 py-2 text-xs">
              <span className="min-w-0 flex-1 truncate">{text(assessment, "activity")}</span>
              <Badge tone={Number(assessment.riskScore) >= 15 ? "red" : Number(assessment.riskScore) >= 8 ? "amber" : "green"}>
                score {assessment.riskScore}
              </Badge>
            </div>
          ))}
          {asArray<Row>(record.riskAssessments).length === 0 ? (
            <p className="text-xs text-muted-foreground">No assessments.</p>
          ) : null}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Corrective actions</CardTitle>
        </CardHeader>
        <CardContent>{correctiveActionsList(asArray<Row>(record.correctiveActions))}</CardContent>
      </Card>
    </div>
  ),
};

export const riskAssessmentsConfig: ResourceConfig = {
  id: "risk-assessments",
  title: "Risk assessments",
  description: "Likelihood × severity scoring with controls and review dates.",
  endpoint: "/risk-assessments",
  permission: "safety:read",
  createPermission: "safety:create",
  createTitle: "Risk assessment",
  plantScoped: true,
  columns: [
    { key: "activity", header: "Activity", render: (row) => <span className="font-medium">{text(row, "activity")}</span> },
    { key: "plant.code", header: "Plant", render: (row) => text(row, "plant.code") },
    { key: "hazard.title", header: "Hazard", render: (row) => text(row, "hazard.title") },
    { key: "likelihood", header: "L", align: "center" },
    { key: "severity", header: "S", align: "center" },
    {
      key: "riskScore",
      header: "Score",
      align: "center",
      render: (row) => (
        <Badge tone={Number(row.riskScore) >= 15 ? "red" : Number(row.riskScore) >= 8 ? "amber" : "green"}>
          {formatNumber(row.riskScore, 0)}
        </Badge>
      ),
    },
    { key: "assessedAt", header: "Assessed", render: (row) => formatDate(row.assessedAt) },
  ],
  createFields: [
    { name: "plantId", label: "Plant", type: "lookup", lookup: "plants", required: true },
    { name: "hazardId", label: "Hazard", type: "lookup", lookup: "hazards" },
    { name: "activity", label: "Activity assessed", required: true, span: 2 },
    { name: "likelihood", label: "Likelihood (1-5)", type: "number", min: 1, max: 5, required: true },
    { name: "severity", label: "Severity (1-5)", type: "number", min: 1, max: 5, required: true },
    { name: "controls", label: "Controls", type: "textarea", required: true, span: 2 },
    { name: "reviewAt", label: "Review date", type: "date" },
  ],
};

export const safetyInspectionsConfig: ResourceConfig = {
  id: "safety-inspections",
  title: "Safety inspections",
  description: "Area inspections, checklists and findings.",
  endpoint: "/safety-inspections",
  permission: "safety:read",
  createPermission: "safety:create",
  createTitle: "Safety inspection",
  plantScoped: true,
  columns: [
    { key: "scheduledAt", header: "Scheduled", render: (row) => formatDate(row.scheduledAt, "dd MMM yyyy HH:mm") },
    { key: "area", header: "Area" },
    { key: "plant.code", header: "Plant", render: (row) => text(row, "plant.code") },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    { key: "completedAt", header: "Completed", render: (row) => formatDate(row.completedAt, "dd MMM HH:mm") },
  ],
  createFields: [
    { name: "plantId", label: "Plant", type: "lookup", lookup: "plants", required: true },
    { name: "area", label: "Area", required: true },
    { name: "scheduledAt", label: "Scheduled at", type: "datetime", required: true },
    {
      name: "checklist",
      label: "Inspection checklist",
      type: "repeater",
      span: 2,
      itemLabel: "Checklist item",
      addLabel: "Add checklist item",
      itemFields: [
        {
          name: "item",
          label: "Check",
          required: true,
          span: 2,
          placeholder: "Fire extinguishers accessible",
        },
        { name: "required", label: "Mandatory check", type: "checkbox" },
      ],
    },
  ],
  rowActions: [
    {
      label: "Complete inspection",
      path: (row) => `/safety-inspections/${row.id}/complete`,
      permission: "safety:update",
      when: (row) => row.status !== "COMPLETED",
      bodyFields: [
        { name: "findings", label: "Findings", type: "textarea", required: true, span: 2 },
        {
          name: "checklist",
          label: "Checklist items verified",
          type: "stringlist",
          span: 2,
          itemLabel: "Verified item",
          addLabel: "Add verified item",
        },
      ],
    },
  ],
};

export const correctiveActionsConfig: ResourceConfig = {
  id: "corrective-actions",
  title: "Corrective actions",
  description: "Actions assigned to close incidents and hazards.",
  endpoint: "/corrective-actions",
  permission: "safety:read",
  createPermission: "safety:create",
  createTitle: "Corrective action",
  plantScoped: true,
  filters: [{ name: "status", label: "Status", options: CORRECTIVE_ACTION_STATUSES }],
  columns: [
    { key: "description", header: "Action", render: (row) => <span className="line-clamp-2 max-w-md">{text(row, "description")}</span> },
    { key: "incident.code", header: "Incident", render: (row) => text(row, "incident.code") },
    { key: "hazard.title", header: "Hazard", render: (row) => text(row, "hazard.title") },
    { key: "dueAt", header: "Due", render: (row) => formatDate(row.dueAt) },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
  ],
  createFields: [
    {
      name: "incidentId",
      label: "Incident",
      type: "lookup",
      lookup: "incidents",
      requiredAny: ["incidentId", "hazardId"],
      requiredAnyMessage: "Select an incident or a hazard for this corrective action.",
      help: "Choose the incident or hazard this action responds to.",
    },
    { name: "hazardId", label: "Hazard", type: "lookup", lookup: "hazards" },
    { name: "assignedToId", label: "Assigned to", type: "lookup", lookup: "users" },
    { name: "dueAt", label: "Due date", type: "date" },
    { name: "description", label: "Action", type: "textarea", required: true, span: 2 },
  ],
  rowActions: [
    {
      label: "Verify action",
      path: (row) => `/corrective-actions/${row.id}/verify`,
      permission: "safety:approve",
      when: (row) => row.status === "COMPLETED",
      bodyFields: [
        {
          name: "status",
          label: "Verification",
          type: "select",
          options: [
            { value: "VERIFIED", label: "Verified" },
            { value: "OPEN", label: "Reopen" },
          ],
          required: true,
        },
      ],
    },
  ],
};

export const permitsConfig: ResourceConfig = {
  id: "permits",
  title: "Permits to work",
  description: "High-risk work authorisation with validity windows.",
  endpoint: "/permits",
  permission: "safety:read",
  createPermission: "permit:create",
  createTitle: "Permit",
  plantScoped: true,
  rowHref: (row) => `/safety/permits/${row.id}`,
  filters: [
    { name: "status", label: "Status", options: PERMIT_STATUSES },
    { name: "type", label: "Type", options: PERMIT_TYPES },
  ],
  columns: [
    { key: "code", header: "Permit", render: (row) => <span className="font-mono text-xs">{text(row, "code")}</span> },
    { key: "type", header: "Type", render: (row) => <Badge tone="blue">{text(row, "type")}</Badge> },
    { key: "plant.code", header: "Plant", render: (row) => text(row, "plant.code") },
    { key: "validFrom", header: "Valid from", render: (row) => formatDate(row.validFrom, "dd MMM yyyy HH:mm") },
    { key: "validTo", header: "Valid to", render: (row) => formatDate(row.validTo, "dd MMM yyyy HH:mm") },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
  ],
  createFields: [
    { name: "plantId", label: "Plant", type: "lookup", lookup: "plants", required: true },
    { name: "unitId", label: "Unit", type: "lookup", lookup: "units" },
    { name: "workOrderId", label: "Work order", type: "lookup", lookup: "workOrders" },
    { name: "type", label: "Permit type", type: "select", options: PERMIT_TYPES, required: true },
    { name: "validFrom", label: "Valid from", type: "datetime", required: true },
    { name: "validTo", label: "Valid to", type: "datetime", required: true },
    { name: "description", label: "Work description", type: "textarea", required: true, span: 2 },
    { name: "safetyPrecautions", label: "Safety precautions", type: "textarea", span: 2 },
    { name: "submit", label: "Submit for approval", type: "checkbox", span: 2 },
  ],
  rowActions: [
    {
      label: "Submit for approval",
      path: (row) => `/permits/${row.id}/submit`,
      permission: "safety:update",
      when: (row) => row.status === "DRAFT",
      successMessage: "Permit submitted for approval",
    },
    {
      label: "Decision",
      path: (row) => `/permits/${row.id}/decision`,
      permission: "permit:approve",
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
      label: "Activate permit",
      path: (row) => `/permits/${row.id}/activate`,
      permission: "permit:close",
      when: (row) => row.status === "APPROVED",
      bodyFields: [{ name: "comment", label: "Note", type: "textarea", span: 2 }],
    },
    {
      label: "Close permit",
      path: (row) => `/permits/${row.id}/close`,
      permission: "permit:close",
      when: (row) => ["ACTIVE", "APPROVED"].includes(row.status),
      bodyFields: [{ name: "comment", label: "Close-out note", type: "textarea", span: 2 }],
      variant: "default",
    },
    {
      label: "Cancel permit",
      path: (row) => `/permits/${row.id}/cancel`,
      permission: "permit:close",
      when: (row) => !["CLOSED", "CANCELLED", "EXPIRED"].includes(row.status),
      variant: "destructive",
      bodyFields: [{ name: "comment", label: "Reason", type: "textarea", span: 2 }],
      confirm: "Cancel this permit?",
    },
  ],
};

export const permitDetail: DetailConfig = {
  id: "permits",
  endpoint: "/permits",
  permission: "safety:read",
  backHref: "/safety/permits",
  backLabel: "Permits",
  title: (row) => row.code,
  subtitle: (row) =>
    `${text(row, "type")} · ${text(row, "plant.name")}${row.unit?.code ? ` · ${text(row, "unit.code")}` : ""}`,
  badge: (row) => row.status,
  actions: permitsConfig.rowActions,
  sections: [
    {
      title: "Permit",
      fields: [
        { label: "Code", value: (row) => <span className="font-mono">{text(row, "code")}</span> },
        { label: "Type", value: (row) => text(row, "type") },
        { label: "Status", value: (row) => <StatusBadge value={row.status} /> },
        { label: "Plant", value: (row) => text(row, "plant.name") },
        { label: "Unit", value: (row) => text(row, "unit.name") },
        { label: "Work order", value: (row) => text(row, "workOrder.code") },
        { label: "Valid from", value: (row) => formatDate(row.validFrom, "dd MMM yyyy HH:mm") },
        { label: "Valid to", value: (row) => formatDate(row.validTo, "dd MMM yyyy HH:mm") },
        { label: "Description", value: (row) => text(row, "description"), span: 2 },
        { label: "Safety precautions", value: (row) => text(row, "safetyPrecautions"), span: 2 },
      ],
    },
  ],
};
