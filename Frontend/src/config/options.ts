import { labelFor } from "./enums";

export interface Option {
  value: string;
  label: string;
}

const options = (values: string[]): Option[] =>
  values.map((value) => ({ value, label: labelFor(value) }));

export const PLANT_TYPES = options([
  "THERMAL",
  "HYDRO",
  "GAS",
  "COAL",
  "NUCLEAR",
  "SOLAR",
  "WIND",
  "DIESEL",
  "COMBINED_CYCLE",
  "OTHER",
]);

export const PLANT_STATUSES = options(["ACTIVE", "CONSTRUCTION", "DECOMMISSIONED", "SUSPENDED"]);
export const UNIT_STATUSES = options([
  "RUNNING",
  "STANDBY",
  "SHUTDOWN",
  "MAINTENANCE",
  "FORCED_OUTAGE",
  "PLANNED_OUTAGE",
]);
export const EQUIPMENT_STATUSES = options([
  "OPERATIONAL",
  "STANDBY",
  "UNDER_MAINTENANCE",
  "FAULTY",
  "OUT_OF_SERVICE",
  "RETIRED",
]);
export const EQUIPMENT_CONDITIONS = options(["EXCELLENT", "GOOD", "FAIR", "POOR", "CRITICAL"]);
export const CRITICALITIES = options(["LOW", "MEDIUM", "HIGH", "CRITICAL"]);

export const OUTAGE_TYPES = options(["PLANNED", "FORCED", "EMERGENCY"]);
export const OUTAGE_STATUSES = options(["OPEN", "ONGOING", "RESOLVED", "CANCELLED"]);
export const SEVERITIES = options(["LOW", "MEDIUM", "HIGH", "CRITICAL"]);
export const SHIFT_ASSIGNMENT_STATUSES = options(["ASSIGNED", "CONFIRMED", "ABSENT", "COMPLETED"]);

export const MAINTENANCE_TYPES = options([
  "PREVENTIVE",
  "CORRECTIVE",
  "BREAKDOWN",
  "PREDICTIVE",
  "INSPECTION",
]);
export const PRIORITIES = options(["LOW", "MEDIUM", "HIGH", "CRITICAL", "EMERGENCY"]);
export const WORK_ORDER_STATUSES = options([
  "DRAFT",
  "PENDING_APPROVAL",
  "APPROVED",
  "REJECTED",
  "IN_PROGRESS",
  "ON_HOLD",
  "PENDING_VERIFICATION",
  "CLOSED",
  "CANCELLED",
  "REOPENED",
]);
export const DECISIONS = [
  { value: "APPROVED", label: "Approve" },
  { value: "REJECTED", label: "Reject" },
];

export const STOCK_TRANSACTION_TYPES = options([
  "RECEIPT",
  "ISSUE",
  "TRANSFER_IN",
  "TRANSFER_OUT",
  "ADJUSTMENT",
  "RETURN",
]);
export const RESERVATION_STATUSES = options(["ACTIVE", "RELEASED", "CONSUMED", "EXPIRED"]);
export const REQUISITION_STATUSES = options([
  "DRAFT",
  "SUBMITTED",
  "APPROVED",
  "REJECTED",
  "CONVERTED",
  "CANCELLED",
]);
export const PURCHASE_ORDER_STATUSES = options([
  "DRAFT",
  "PENDING_APPROVAL",
  "APPROVED",
  "SENT",
  "PARTIALLY_RECEIVED",
  "RECEIVED",
  "CANCELLED",
  "CLOSED",
]);

export const EMPLOYMENT_STATUSES = options([
  "ACTIVE",
  "ON_LEAVE",
  "SUSPENDED",
  "RESIGNED",
  "RETIRED",
  "TERMINATED",
]);
export const ATTENDANCE_STATUSES = options(["PRESENT", "ABSENT", "LATE", "HALF_DAY", "LEAVE", "HOLIDAY"]);
export const LEAVE_STATUSES = options(["PENDING", "APPROVED", "REJECTED", "CANCELLED"]);
export const TRAINING_STATUSES = options(["PLANNED", "IN_PROGRESS", "COMPLETED", "EXPIRED", "CANCELLED"]);
export const CERTIFICATION_STATUSES = options(["VALID", "EXPIRING_SOON", "EXPIRED", "REVOKED"]);

export const INCIDENT_TYPES = options([
  "INJURY",
  "NEAR_MISS",
  "PROPERTY_DAMAGE",
  "ENVIRONMENTAL",
  "FIRE",
  "CHEMICAL",
  "ELECTRICAL",
  "OTHER",
]);
export const RISK_LEVELS = options(["LOW", "MEDIUM", "HIGH", "EXTREME"]);
export const PERMIT_TYPES = options([
  "ELECTRICAL",
  "MECHANICAL",
  "CONFINED_SPACE",
  "HOT_WORK",
  "WORK_AT_HEIGHT",
  "GENERAL",
]);
export const PERMIT_STATUSES = options([
  "DRAFT",
  "PENDING_APPROVAL",
  "APPROVED",
  "REJECTED",
  "ACTIVE",
  "CLOSED",
  "EXPIRED",
  "CANCELLED",
]);
export const CORRECTIVE_ACTION_STATUSES = options([
  "OPEN",
  "IN_PROGRESS",
  "COMPLETED",
  "VERIFIED",
  "CANCELLED",
]);

export const DOCUMENT_STATUSES = options([
  "DRAFT",
  "PENDING_APPROVAL",
  "APPROVED",
  "REJECTED",
  "ARCHIVED",
  "EXPIRED",
]);

export const WORKFLOW_STATUSES = options([
  "PENDING",
  "IN_PROGRESS",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
  "EXPIRED",
]);

export const USER_STATUSES = options(["ACTIVE", "INACTIVE", "SUSPENDED", "LOCKED"]);

export const YES_NO = [
  { value: "true", label: "Yes" },
  { value: "false", label: "No" },
];
