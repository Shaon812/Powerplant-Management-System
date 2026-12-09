import { titleCase } from "@/lib/format";

export type Tone = "green" | "amber" | "red" | "blue" | "slate" | "violet";

const TONE_BY_VALUE: Record<string, Tone> = {
  // positive / healthy
  ACTIVE: "green",
  APPROVED: "green",
  CLOSED: "green",
  COMPLETED: "green",
  RECEIVED: "green",
  VERIFIED: "green",
  VALID: "green",
  RUNNING: "green",
  OPERATIONAL: "green",
  PRESENT: "green",
  SENT: "green",
  CONFIRMED: "green",
  RESOLVED: "green",
  EXCELLENT: "green",
  GOOD: "green",
  LOW: "green",

  // attention / in-flight
  PENDING: "amber",
  PENDING_APPROVAL: "amber",
  PENDING_VERIFICATION: "amber",
  IN_PROGRESS: "amber",
  DRAFT: "amber",
  SUBMITTED: "amber",
  ON_HOLD: "amber",
  STANDBY: "amber",
  UNDER_MAINTENANCE: "amber",
  LATE: "amber",
  HALF_DAY: "amber",
  EXPIRING_SOON: "amber",
  PARTIALLY_RECEIVED: "amber",
  REOPENED: "amber",
  MEDIUM: "amber",
  FAIR: "amber",
  CONSTRUCTION: "amber",
  PLANNED: "amber",
  PROCESSING: "amber",

  // danger / negative
  REJECTED: "red",
  CANCELLED: "red",
  FAILED: "red",
  FAULTY: "red",
  EXPIRED: "red",
  FORCED_OUTAGE: "red",
  CRITICAL: "red",
  EXTREME: "red",
  EMERGENCY: "red",
  ABSENT: "red",
  RETIRED: "red",
  OUT_OF_SERVICE: "red",
  LOCKED: "red",
  SUSPENDED: "red",
  TERMINATED: "red",
  POOR: "red",
  HIGH: "red",
  REVOKED: "red",
  RESIGNED: "red",

  // informative
  ASSIGNED: "blue",
  OPEN: "blue",
  ONGOING: "blue",
  IN_APP: "blue",
  EMAIL: "blue",

  // neutral
  INACTIVE: "slate",
  ARCHIVED: "slate",
  DECOMMISSIONED: "slate",
  SHUTDOWN: "slate",
  MAINTENANCE: "slate",
  PLANNED_OUTAGE: "slate",
  RELEASED: "slate",
  CONVERTED: "slate",
  DELEGATED: "violet",
  TRANSFER_IN: "violet",
  TRANSFER_OUT: "violet",
  ADJUSTMENT: "violet",
  RETURN: "violet",
  MANUAL: "violet",
  SCADA: "violet",
  ESTIMATED: "violet",
};

export function toneFor(value?: string | null): Tone {
  if (!value) return "slate";
  return TONE_BY_VALUE[value] ?? "slate";
}

export function labelFor(value?: string | null): string {
  if (!value) return "—";
  return titleCase(value);
}
