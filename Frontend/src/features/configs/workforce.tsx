"use client";

import * as React from "react";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, formatNumber } from "@/lib/format";
import { asArray, text, toNumber } from "@/lib/rows";
import {
  ATTENDANCE_STATUSES,
  CERTIFICATION_STATUSES,
  EMPLOYMENT_STATUSES,
  LEAVE_STATUSES,
  TRAINING_STATUSES,
} from "@/config/options";
import type { DetailConfig, ResourceConfig } from "../types";
import type { Row } from "@/lib/types";

const EmployeeSkills = ({ record }: { record: Row; refresh: () => void }) => {
  const skills = asArray<Row>(record.skills);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Skills & certifications</CardTitle>
      </CardHeader>
      <CardContent>
        {skills.length === 0 ? <p className="text-xs text-muted-foreground">No skills recorded.</p> : null}
        <div className="grid gap-2 sm:grid-cols-2">
          {skills.map((entry) => (
            <div key={entry.id} className="flex items-center justify-between rounded-md border border-border/70 px-3 py-2">
              <div>
                <p className="text-xs font-medium">{text(entry, "skill.name")}</p>
                <p className="text-[10px] text-muted-foreground">{text(entry, "skill.code")}</p>
              </div>
              <Badge tone="blue">Level {formatNumber(entry.level, 0)}</Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export const employeesConfig: ResourceConfig = {
  id: "employees",
  title: "Employees",
  description: "Workforce records, plant assignment and skill coverage.",
  endpoint: "/employees",
  permission: "employee:read",
  createPermission: "employee:create",
  createTitle: "Employee",
  plantScoped: true,
  defaultSort: "employeeNo",
  rowHref: (row) => `/workforce/employees/${row.id}`,
  filters: [{ name: "employmentStatus", label: "Employment", options: EMPLOYMENT_STATUSES }],
  columns: [
    {
      key: "employeeNo",
      header: "Employee",
      render: (row) => (
        <div>
          <p className="font-medium">
            {text(row, "firstName")} {text(row, "lastName")}
          </p>
          <p className="font-mono text-[10px] text-muted-foreground">{text(row, "employeeNo")}</p>
        </div>
      ),
    },
    { key: "designation", header: "Designation" },
    { key: "plant.code", header: "Plant", render: (row) => text(row, "plant.code") },
    { key: "department.name", header: "Department", render: (row) => text(row, "department.name") },
    { key: "employmentStatus", header: "Status", render: (row) => <StatusBadge value={row.employmentStatus} /> },
    {
      key: "_count.certifications",
      header: "Certs",
      align: "right",
      render: (row) => formatNumber(row._count?.certifications ?? 0, 0),
    },
  ],
  createFields: [
    { name: "employeeNo", label: "Employee number", required: true },
    { name: "userId", label: "Linked user account", type: "lookup", lookup: "users" },
    { name: "plantId", label: "Plant", type: "lookup", lookup: "plants" },
    { name: "departmentId", label: "Department", type: "lookup", lookup: "departments" },
    { name: "firstName", label: "First name", required: true },
    { name: "lastName", label: "Last name", required: true },
    { name: "designation", label: "Designation", required: true },
    { name: "qualification", label: "Qualification" },
    { name: "email", label: "Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "employmentStatus", label: "Employment status", type: "select", options: EMPLOYMENT_STATUSES, defaultValue: "ACTIVE" },
    { name: "joinedAt", label: "Joined on", type: "date" },
    { name: "shiftTeam", label: "Shift team" },
  ],
  rowActions: [
    {
      label: "Archive employee",
      method: "DELETE",
      permission: "employee:update",
      path: (row) => `/employees/${row.id}`,
      confirm: "Archive this employee record?",
      variant: "destructive",
    },
  ],
};

export const employeeDetail: DetailConfig = {
  id: "employees",
  endpoint: "/employees",
  permission: "employee:read",
  backHref: "/workforce/employees",
  backLabel: "Employees",
  title: (row) => `${text(row, "firstName")} ${text(row, "lastName")}`,
  subtitle: (row) => `${text(row, "employeeNo")} · ${text(row, "designation")} · ${text(row, "plant.name")}`,
  badge: (row) => row.employmentStatus,
  actions: [
    {
      label: "Add skill",
      permission: "employee:update",
      path: (row) => `/employees/${row.id}/skills`,
      bodyFields: [
        { name: "skillId", label: "Skill", type: "lookup", lookup: "skills", required: true },
        { name: "level", label: "Level (1-5)", type: "number", min: 1, max: 5, required: true },
        { name: "certifiedAt", label: "Certified on", type: "date" },
      ],
      successMessage: "Skill added",
    },
  ],
  sections: [
    {
      title: "Employee profile",
      fields: [
        { label: "Employee no.", value: (row) => <span className="font-mono">{text(row, "employeeNo")}</span> },
        { label: "Designation", value: (row) => text(row, "designation") },
        { label: "Plant", value: (row) => text(row, "plant.name") },
        { label: "Department", value: (row) => text(row, "department.name") },
        { label: "Employment", value: (row) => <StatusBadge value={row.employmentStatus} /> },
        { label: "Shift team", value: (row) => text(row, "shiftTeam") },
        { label: "Email", value: (row) => text(row, "email") },
        { label: "Phone", value: (row) => text(row, "phone") },
        { label: "Qualification", value: (row) => text(row, "qualification") },
        { label: "Joined", value: (row) => formatDate(row.joinedAt) },
        { label: "Linked user", value: (row) => text(row, "user.email") },
      ],
    },
    {
      title: "Coverage",
      fields: [
        { label: "Attendance records", value: (row) => formatNumber(row._count?.attendance ?? 0, 0) },
        { label: "Trainings", value: (row) => formatNumber(row._count?.trainings ?? 0, 0) },
        { label: "Certifications", value: (row) => formatNumber(row._count?.certifications ?? 0, 0) },
      ],
    },
  ],
  editPermission: "employee:update",
  editFields: [
    { name: "firstName", label: "First name", required: true },
    { name: "lastName", label: "Last name", required: true },
    { name: "designation", label: "Designation" },
    { name: "qualification", label: "Qualification" },
    { name: "email", label: "Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "employmentStatus", label: "Employment status", type: "select", options: EMPLOYMENT_STATUSES },
    { name: "shiftTeam", label: "Shift team" },
    { name: "joinedAt", label: "Joined on", type: "date" },
  ],
  render: EmployeeSkills,
};

export const attendanceConfig: ResourceConfig = {
  id: "attendance",
  title: "Attendance",
  description: "Daily attendance and shift check-in/out records.",
  endpoint: "/attendance",
  permission: "attendance:read",
  createPermission: "attendance:create",
  createTitle: "Attendance record",
  plantScoped: true,
  filters: [{ name: "status", label: "Status", options: ATTENDANCE_STATUSES }],
  columns: [
    { key: "date", header: "Date", render: (row) => formatDate(row.date, "dd MMM yyyy") },
    {
      key: "employee",
      header: "Employee",
      render: (row) => (
        <div>
          <p className="font-medium">
            {text(row, "employee.firstName")} {text(row, "employee.lastName")}
          </p>
          <p className="font-mono text-[10px] text-muted-foreground">{text(row, "employee.employeeNo")}</p>
        </div>
      ),
    },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    { key: "checkIn", header: "Check in", render: (row) => formatDate(row.checkIn, "dd MMM HH:mm") },
    { key: "checkOut", header: "Check out", render: (row) => formatDate(row.checkOut, "dd MMM HH:mm") },
    { key: "notes", header: "Notes", render: (row) => text(row, "notes") },
  ],
  createFields: [
    { name: "employeeId", label: "Employee", type: "lookup", lookup: "employees", required: true, span: 2 },
    { name: "date", label: "Date", type: "date", required: true },
    { name: "status", label: "Status", type: "select", options: ATTENDANCE_STATUSES, defaultValue: "PRESENT" },
    { name: "shiftDefinitionId", label: "Shift", type: "lookup", lookup: "shiftDefinitions" },
    { name: "checkIn", label: "Check in", type: "datetime" },
    { name: "checkOut", label: "Check out", type: "datetime" },
    { name: "notes", label: "Notes", type: "textarea", span: 2 },
  ],
};

export const leaveRequestsConfig: ResourceConfig = {
  id: "leave-requests",
  title: "Leave requests",
  description: "Absence requests awaiting decision or already resolved.",
  endpoint: "/leave-requests",
  permission: "attendance:read",
  createPermission: "attendance:create",
  createTitle: "Leave request",
  plantScoped: true,
  filters: [{ name: "status", label: "Status", options: LEAVE_STATUSES }],
  columns: [
    {
      key: "employee",
      header: "Employee",
      render: (row) => (
        <div>
          <p className="font-medium">
            {text(row, "employee.firstName")} {text(row, "employee.lastName")}
          </p>
          <p className="font-mono text-[10px] text-muted-foreground">{text(row, "employee.employeeNo")}</p>
        </div>
      ),
    },
    { key: "type", header: "Type" },
    { key: "startDate", header: "From", render: (row) => formatDate(row.startDate) },
    { key: "endDate", header: "To", render: (row) => formatDate(row.endDate) },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
  ],
  createFields: [
    { name: "employeeId", label: "Employee", type: "lookup", lookup: "employees", required: true, span: 2 },
    { name: "type", label: "Leave type", required: true, placeholder: "Annual, sick, casual…" },
    { name: "startDate", label: "Start date", type: "date", required: true },
    { name: "endDate", label: "End date", type: "date", required: true },
    { name: "reason", label: "Reason", type: "textarea", required: true, span: 2 },
  ],
  rowActions: [
    {
      label: "Decision",
      path: (row) => `/leave-requests/${row.id}/decision`,
      permission: "attendance:update",
      when: (row) => row.status === "PENDING",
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
      ],
    },
  ],
};

export const trainingConfig: ResourceConfig = {
  id: "training-records",
  title: "Training records",
  description: "Completed and planned workforce training.",
  endpoint: "/training-records",
  permission: "employee:read",
  createPermission: "employee:update",
  createTitle: "Training record",
  plantScoped: true,
  filters: [{ name: "status", label: "Status", options: TRAINING_STATUSES }],
  columns: [
    {
      key: "employee",
      header: "Employee",
      render: (row) => `${text(row, "employee.firstName")} ${text(row, "employee.lastName")}`,
    },
    { key: "title", header: "Training" },
    { key: "provider", header: "Provider", render: (row) => text(row, "provider") },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    { key: "completedAt", header: "Completed", render: (row) => formatDate(row.completedAt) },
    { key: "expiresAt", header: "Expires", render: (row) => formatDate(row.expiresAt) },
  ],
  createFields: [
    { name: "employeeId", label: "Employee", type: "lookup", lookup: "employees", required: true, span: 2 },
    { name: "title", label: "Training title", required: true },
    { name: "provider", label: "Provider" },
    { name: "status", label: "Status", type: "select", options: TRAINING_STATUSES, defaultValue: "COMPLETED" },
    { name: "completedAt", label: "Completed at", type: "date" },
    { name: "expiresAt", label: "Expires at", type: "date" },
  ],
};

export const certificationsConfig: ResourceConfig = {
  id: "certifications",
  title: "Certifications",
  description: "Statutory and internal certifications with expiry tracking.",
  endpoint: "/certifications",
  permission: "employee:read",
  createPermission: "employee:update",
  createTitle: "Certification",
  plantScoped: true,
  filters: [{ name: "status", label: "Status", options: CERTIFICATION_STATUSES }],
  columns: [
    {
      key: "employee",
      header: "Employee",
      render: (row) => `${text(row, "employee.firstName")} ${text(row, "employee.lastName")}`,
    },
    { key: "name", header: "Certification" },
    { key: "issuedAt", header: "Issued", render: (row) => formatDate(row.issuedAt) },
    { key: "expiresAt", header: "Expires", render: (row) => formatDate(row.expiresAt) },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
  ],
  createFields: [
    { name: "employeeId", label: "Employee", type: "lookup", lookup: "employees", required: true, span: 2 },
    { name: "name", label: "Certification name", required: true },
    { name: "issuedAt", label: "Issued on", type: "date", required: true },
    { name: "expiresAt", label: "Expires on", type: "date", required: true },
    { name: "status", label: "Status", type: "select", options: CERTIFICATION_STATUSES, defaultValue: "VALID" },
  ],
};

export const skillsConfig: ResourceConfig = {
  id: "skills",
  title: "Skills",
  description: "Skill catalogue used by employee competency records.",
  endpoint: "/skills",
  permission: "employee:read",
  createPermission: "employee:update",
  createTitle: "Skill",
  plantScoped: false,
  paginated: false,
  columns: [
    { key: "code", header: "Code", render: (row) => <span className="font-mono text-xs">{text(row, "code")}</span> },
    { key: "name", header: "Skill" },
    { key: "description", header: "Description", render: (row) => text(row, "description") },
  ],
  createFields: [
    { name: "code", label: "Skill code", required: true },
    { name: "name", label: "Skill name", required: true },
    { name: "description", label: "Description", type: "textarea", span: 2 },
  ],
};

export const workforceSummary = (records: Row[]) =>
  records.reduce((total, record) => total + toNumber(record?.level), 0);
