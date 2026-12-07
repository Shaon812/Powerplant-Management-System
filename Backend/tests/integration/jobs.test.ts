import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../../src/lib/prisma.ts';
import { runComplianceScan } from '../../src/jobs/compliance.ts';
import { runHousekeeping } from '../../src/jobs/housekeeping.ts';
import { drainOutbox } from '../../src/jobs/outbox.ts';
import { createNotification } from '../../src/modules/notifications/notifications.repository.ts';
import { INTEGRATION_ENABLED, seedFixtures, type Fixtures } from './helpers.ts';

const describeIntegration = INTEGRATION_ENABLED ? describe : describe.skip;

describeIntegration('background jobs', () => {
  let fixtures: Fixtures;

  beforeAll(async () => {
    fixtures = await seedFixtures();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('raises one overdue notification per work order and deduplicates scans', async () => {
    const overdue = await prisma.workOrder.create({
      data: {
        code: 'IT-JOB-WO-1',
        plantId: fixtures.plantAId,
        title: 'Overdue integration work order',
        description: 'Used by the compliance scan test',
        type: 'CORRECTIVE',
        priority: 'HIGH',
        status: 'IN_PROGRESS',
        reportedById: fixtures.adminId,
        createdById: fixtures.adminId,
        assignedToId: fixtures.adminId,
        plannedEnd: new Date(Date.now() - 60 * 60 * 1000),
      },
    });

    const first = await runComplianceScan();
    expect(first.overdueWorkOrders).toBeGreaterThanOrEqual(1);
    expect(first.notificationsCreated).toBeGreaterThanOrEqual(1);

    const created = await prisma.notification.findMany({
      where: {
        type: 'work_order.overdue',
        entityType: 'WorkOrder',
        entityId: overdue.id,
        userId: fixtures.adminId,
      },
    });
    expect(created).toHaveLength(1);

    const second = await runComplianceScan();
    expect(second.notificationsCreated).toBe(0);
  });

  it('queues external notifications in the outbox and retries failed delivery', async () => {
    const before = await prisma.outboxMessage.count();

    const notification = await createNotification({
      userId: fixtures.adminId,
      type: 'integration.test',
      title: 'External delivery test',
      body: 'This notification goes through the outbox',
      channel: 'EMAIL',
    });

    const queued = await prisma.outboxMessage.findFirst({
      where: { type: 'notification.dispatch' },
      orderBy: { createdAt: 'desc' },
    });
    expect(queued).not.toBeNull();
    expect(await prisma.outboxMessage.count()).toBe(before + 1);

    const result = await drainOutbox();
    expect(result.processed).toBe(0);

    const after = await prisma.outboxMessage.findUniqueOrThrow({ where: { id: queued!.id } });
    expect(after.attempts).toBe(1);
    expect(after.status).toBe('PENDING');
    expect(after.lastError).toMatch(/SMTP is not configured|No delivery provider/);

    await prisma.notification.delete({ where: { id: notification.id } });
    await prisma.outboxMessage.delete({ where: { id: queued!.id } });
  });

  it('purges expired idempotency keys and old delivered outbox messages', async () => {
    const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const longAgo = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000);

    const expiredKey = await prisma.idempotencyKey.create({
      data: {
        key: 'it-housekeeping-key',
        userId: fixtures.adminId,
        endpoint: '/api/v1/integration',
        requestHash: 'integration-hash',
        expiresAt: hourAgo,
      },
    });

    const delivered = await prisma.outboxMessage.create({
      data: {
        type: 'integration.housekeeping',
        payload: {},
        status: 'SENT',
        processedAt: longAgo,
      },
    });

    const pending = await prisma.outboxMessage.create({
      data: { type: 'integration.pending', payload: {} },
    });

    const fresh = await prisma.outboxMessage.create({
      data: {
        type: 'integration.fresh',
        payload: {},
        status: 'SENT',
        processedAt: new Date(),
      },
    });

    const summary = await runHousekeeping();
    expect(summary.idempotencyKeysDeleted).toBeGreaterThanOrEqual(1);
    expect(summary.outboxMessagesDeleted).toBeGreaterThanOrEqual(1);

    expect(await prisma.idempotencyKey.findUnique({ where: { id: expiredKey.id } })).toBeNull();
    expect(await prisma.outboxMessage.findUnique({ where: { id: delivered.id } })).toBeNull();
    // Backlog and recent deliveries are preserved.
    expect(await prisma.outboxMessage.findUnique({ where: { id: pending.id } })).not.toBeNull();
    expect(await prisma.outboxMessage.findUnique({ where: { id: fresh.id } })).not.toBeNull();

    await prisma.outboxMessage.deleteMany({ where: { id: { in: [pending.id, fresh.id] } } });
  });

  it('rejects updates and deletes on audit logs at the database level', async () => {
    const log = await prisma.auditLog.create({
      data: {
        action: 'integration.audit_probe',
        entityType: 'Integration',
        after: { step: 'created' },
      },
    });

    await expect(
      prisma.auditLog.update({ where: { id: log.id }, data: { action: 'tampered' } }),
    ).rejects.toThrow(/append-only/);

    await expect(prisma.auditLog.delete({ where: { id: log.id } })).rejects.toThrow(/append-only/);
  });

  it('does not queue in-app notifications', async () => {
    const before = await prisma.outboxMessage.count();

    const notification = await createNotification({
      userId: fixtures.adminId,
      type: 'integration.test',
      title: 'In-app delivery test',
      body: 'In-app notifications are delivered by the row itself',
    });

    expect(await prisma.outboxMessage.count()).toBe(before);
    await prisma.notification.delete({ where: { id: notification.id } });
  });
});
