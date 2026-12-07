import type { Prisma } from '../generated/prisma/client.ts';
import { logger } from '../lib/logger.ts';
import { prisma } from '../lib/prisma.ts';

const DUE_WINDOW_DAYS = 30;
const DEDUPE_WINDOW_HOURS = 24;
const MAX_ITEMS = 200;

export interface ComplianceScanSummary {
  overdueWorkOrders: number;
  expiringCertifications: number;
  expiringDocuments: number;
  notificationsCreated: number;
}

function hoursAgo(date: Date, hours: number): Date {
  return new Date(date.getTime() - hours * 60 * 60 * 1000);
}

function daysFromNow(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

/**
 * Scans operational records for items that need attention and raises in-app
 * notifications for the responsible users.
 *
 * The scan is idempotent: a notification for the same `type` + `entityId` is
 * only created once per DEDUPE_WINDOW_HOURS, so running the job frequently (or
 * replaying it after a crash) does not spam users.
 */
export async function runComplianceScan(now = new Date()): Promise<ComplianceScanSummary> {
  const dueBy = daysFromNow(now, DUE_WINDOW_DAYS);

  const [overdueWorkOrders, expiringCertifications, expiringDocuments] = await Promise.all([
    prisma.workOrder.findMany({
      where: {
        assignedToId: { not: null },
        plannedEnd: { not: null, lt: now },
        status: { in: ['APPROVED', 'IN_PROGRESS', 'ON_HOLD', 'PENDING_VERIFICATION'] },
      },
      select: { id: true, code: true, title: true, assignedToId: true, plannedEnd: true },
      take: MAX_ITEMS,
    }),
    prisma.certification.findMany({
      where: {
        status: { in: ['VALID', 'EXPIRING_SOON'] },
        expiresAt: { gte: now, lte: dueBy },
        employee: { userId: { not: null } },
      },
      select: {
        id: true,
        name: true,
        expiresAt: true,
        employee: { select: { userId: true, firstName: true, lastName: true } },
      },
      take: MAX_ITEMS,
    }),
    prisma.document.findMany({
      where: {
        deletedAt: null,
        status: 'APPROVED',
        expiresAt: { gte: now, lte: dueBy },
      },
      select: { id: true, code: true, title: true, expiresAt: true, ownerId: true },
      take: MAX_ITEMS,
    }),
  ]);

  interface Candidate {
    userId: string;
    type: string;
    title: string;
    body: string;
    entityType: string;
    entityId: string;
  }

  const candidates: Candidate[] = [];

  for (const workOrder of overdueWorkOrders) {
    if (!workOrder.assignedToId) continue;
    candidates.push({
      userId: workOrder.assignedToId,
      type: 'work_order.overdue',
      title: `Work order ${workOrder.code} is overdue`,
      body: `"${workOrder.title}" was due ${workOrder.plannedEnd?.toISOString() ?? 'earlier'} and is still open.`,
      entityType: 'WorkOrder',
      entityId: workOrder.id,
    });
  }

  for (const certification of expiringCertifications) {
    const userId = certification.employee.userId;
    if (!userId) continue;
    candidates.push({
      userId,
      type: 'certification.expiring',
      title: `Certification "${certification.name}" expires soon`,
      body: `Certification expires on ${certification.expiresAt.toISOString().slice(0, 10)}.`,
      entityType: 'Certification',
      entityId: certification.id,
    });
  }

  for (const document of expiringDocuments) {
    if (!document.expiresAt) continue;
    candidates.push({
      userId: document.ownerId,
      type: 'document.expiring',
      title: `Document ${document.code} expires soon`,
      body: `"${document.title}" expires on ${document.expiresAt.toISOString().slice(0, 10)}.`,
      entityType: 'Document',
      entityId: document.id,
    });
  }

  if (candidates.length === 0) {
    return {
      overdueWorkOrders: overdueWorkOrders.length,
      expiringCertifications: expiringCertifications.length,
      expiringDocuments: expiringDocuments.length,
      notificationsCreated: 0,
    };
  }

  const existing = await prisma.notification.findMany({
    where: {
      type: { in: [...new Set(candidates.map((candidate) => candidate.type))] },
      entityId: { in: candidates.map((candidate) => candidate.entityId) },
      createdAt: { gte: hoursAgo(now, DEDUPE_WINDOW_HOURS) },
    },
    select: { type: true, entityId: true },
  });

  const notified = new Set(existing.map((item) => `${item.type}:${item.entityId}`));
  const data: Prisma.NotificationCreateManyInput[] = [];

  for (const candidate of candidates) {
    const key = `${candidate.type}:${candidate.entityId}`;
    if (notified.has(key)) continue;
    notified.add(key);
    data.push({
      userId: candidate.userId,
      type: candidate.type,
      title: candidate.title,
      body: candidate.body,
      channel: 'IN_APP',
      entityType: candidate.entityType,
      entityId: candidate.entityId,
    });
  }

  if (data.length > 0) {
    await prisma.notification.createMany({ data });
    logger.info({ count: data.length }, 'Compliance scan created notifications');
  }

  return {
    overdueWorkOrders: overdueWorkOrders.length,
    expiringCertifications: expiringCertifications.length,
    expiringDocuments: expiringDocuments.length,
    notificationsCreated: data.length,
  };
}
