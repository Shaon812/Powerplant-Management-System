import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../../src/lib/prisma.ts';
import { runComplianceScan } from '../../src/jobs/compliance.ts';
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
    expect(after.lastError).toContain('No delivery provider');

    await prisma.notification.delete({ where: { id: notification.id } });
    await prisma.outboxMessage.delete({ where: { id: queued!.id } });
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
