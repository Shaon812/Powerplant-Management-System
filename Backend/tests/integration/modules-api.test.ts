import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../../src/app.ts';
import { prisma } from '../../src/lib/prisma.ts';
import {
  FIXTURES,
  INTEGRATION_ENABLED,
  INTEGRATION_PASSWORD,
  csrfTokenFrom,
  seedFixtures,
  type Fixtures,
} from './helpers.ts';

const describeIntegration = INTEGRATION_ENABLED ? describe : describe.skip;

const describeModule = describeIntegration;

describeModule('Domain module integration', () => {
  let app: Express;
  let fixtures: Fixtures;
  let equipmentId: string;

  beforeAll(async () => {
    app = await createApp();
    fixtures = await seedFixtures();

    const category = await prisma.equipmentCategory.create({
      data: { code: 'IT-MOD-CAT', name: 'Integration Module Category' },
    });

    const equipment = await prisma.equipment.create({
      data: {
        plantId: fixtures.plantAId,
        unitId: fixtures.unitAId,
        categoryId: category.id,
        code: 'IT-MOD-EQ-01',
        name: 'Integration Module Equipment',
      },
    });
    equipmentId = equipment.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  async function login(email: string) {
    const agent = request.agent(app);
    const response = await agent
      .post('/api/v1/auth/login')
      .send({ email, password: INTEGRATION_PASSWORD });

    expect(response.status).toBe(200);
    return { agent, csrf: csrfTokenFrom(response) };
  }

  it('runs inventory receive, issue, transfer, reservation and low-stock flows', async () => {
    const { agent, csrf } = await login(FIXTURES.adminEmail);

    const warehouse = await agent
      .post('/api/v1/warehouses')
      .set('X-CSRF-Token', csrf)
      .send({ plantId: fixtures.plantAId, code: 'IT-WH-1', name: 'Integration Warehouse 1' });
    expect(warehouse.status).toBe(201);

    const warehouse2 = await agent
      .post('/api/v1/warehouses')
      .set('X-CSRF-Token', csrf)
      .send({ plantId: fixtures.plantAId, code: 'IT-WH-2', name: 'Integration Warehouse 2' });
    expect(warehouse2.status).toBe(201);

    const item = await agent
      .post('/api/v1/inventory-items')
      .set('X-CSRF-Token', csrf)
      .send({
        code: 'IT-ITEM-1',
        name: 'Integration Bearing',
        category: 'Mechanical',
        unit: 'EA',
        reorderLevel: 50,
        unitCost: 12.5,
      });
    expect(item.status).toBe(201);
    const itemId = item.body.data.id as string;

    const receive = await agent
      .post('/api/v1/stock/receive')
      .set('X-CSRF-Token', csrf)
      .send({
        itemId,
        warehouseId: warehouse.body.data.id,
        quantity: 100,
        reason: 'Integration receipt',
      });
    expect(receive.status).toBe(201);
    expect(receive.body.data.quantity).toBe(100);

    const issue = await agent
      .post('/api/v1/stock/issue')
      .set('X-CSRF-Token', csrf)
      .send({
        itemId,
        warehouseId: warehouse.body.data.id,
        quantity: 20,
        reason: 'Integration issue',
      });
    expect(issue.status).toBe(201);

    const insufficient = await agent
      .post('/api/v1/stock/issue')
      .set('X-CSRF-Token', csrf)
      .send({
        itemId,
        warehouseId: warehouse.body.data.id,
        quantity: 10000,
        reason: 'Too much',
      });
    expect(insufficient.status).toBe(409);

    const transfer = await agent
      .post('/api/v1/stock/transfer')
      .set('X-CSRF-Token', csrf)
      .send({
        itemId,
        fromWarehouseId: warehouse.body.data.id,
        toWarehouseId: warehouse2.body.data.id,
        quantity: 10,
        reason: 'Integration transfer',
      });
    expect(transfer.status).toBe(201);

    const reservation = await agent
      .post('/api/v1/stock-reservations')
      .set('X-CSRF-Token', csrf)
      .send({ itemId, warehouseId: warehouse2.body.data.id, quantity: 5 });
    expect(reservation.status).toBe(201);

    const release = await agent
      .post(`/api/v1/stock-reservations/${reservation.body.data.id}/release`)
      .set('X-CSRF-Token', csrf)
      .send({});
    expect(release.status).toBe(200);
    expect(release.body.data.status).toBe('RELEASED');

    const stock = await agent.get(
      `/api/v1/stock?warehouseId=${warehouse2.body.data.id}&itemId=${itemId}`,
    );
    expect(stock.status).toBe(200);
    expect(stock.body.data[0].quantity).toBe(10);

    const lowStock = await agent.get('/api/v1/inventory-items?lowStockOnly=true');
    expect(lowStock.status).toBe(200);
  });

  it('rejects cross-plant inventory writes for a plant-scoped operator', async () => {
    const { agent, csrf } = await login(FIXTURES.operatorEmail);

    const denied = await agent
      .post('/api/v1/warehouses')
      .set('X-CSRF-Token', csrf)
      .send({ plantId: fixtures.plantBId, code: 'IT-WH-X', name: 'Cross plant warehouse' });

    expect(denied.status).toBe(403);
    expect(denied.body.code).toBe('FORBIDDEN');
  });

  it('records generation, verifies it and aggregates the report', async () => {
    const { agent, csrf } = await login(FIXTURES.adminEmail);

    const shift = await agent
      .post('/api/v1/shift-definitions')
      .set('X-CSRF-Token', csrf)
      .send({ plantId: fixtures.plantAId, code: 'IT-A', name: 'Integration Shift A', startTime: '06:00', endTime: '14:00' });
    expect(shift.status).toBe(201);

    const start = new Date(Date.now() - 60 * 60 * 1000);
    const end = new Date();
    const generation = await agent
      .post('/api/v1/generation')
      .set('X-CSRF-Token', csrf)
      .send({
        plantId: fixtures.plantAId,
        unitId: fixtures.unitAId,
        intervalStart: start.toISOString(),
        intervalEnd: end.toISOString(),
        grossMwh: 42.5,
        netMwh: 41.25,
      });
    expect(generation.status).toBe(201);

    const verify = await agent
      .post(`/api/v1/generation/${generation.body.data.id}/verify`)
      .set('X-CSRF-Token', csrf)
      .send({ notes: 'Verified in integration test' });
    expect(verify.status).toBe(200);
    expect(verify.body.data.verifiedById).toBe(fixtures.adminId);

    const report = await agent.get(`/api/v1/reports/generation?plantId=${fixtures.plantAId}`);
    expect(report.status).toBe(200);
    expect(report.body.data.totals.records).toBeGreaterThanOrEqual(1);
    expect(report.body.data.totals.netMwh).toBeGreaterThanOrEqual(41.25);
  });

  it('runs the maintenance work-order lifecycle and plan creation', async () => {
    const { agent, csrf } = await login(FIXTURES.adminEmail);

    const plan = await agent
      .post('/api/v1/maintenance-plans')
      .set('X-CSRF-Token', csrf)
      .send({
        equipmentId,
        code: 'IT-PLAN-1',
        name: 'Integration Preventive Plan',
        type: 'PREVENTIVE',
        frequencyDays: 30,
        tasks: [{ description: 'Inspect integration bearing' }],
      });
    expect(plan.status).toBe(201);

    const workOrder = await agent
      .post('/api/v1/work-orders')
      .set('X-CSRF-Token', csrf)
      .send({
        plantId: fixtures.plantAId,
        unitId: fixtures.unitAId,
        equipmentId,
        maintenancePlanId: plan.body.data.id,
        title: 'Integration work order',
        description: 'Replace integration bearing',
        type: 'CORRECTIVE',
        priority: 'HIGH',
        submitForApproval: true,
        tasks: [{ description: 'Remove old bearing', estimatedHours: 2 }],
      });
    if (workOrder.status !== 201) {
      throw new Error(`Work order creation failed: ${JSON.stringify(workOrder.body)}`);
    }
    expect(workOrder.body.data.status).toBe('PENDING_APPROVAL');
    const workOrderId = workOrder.body.data.id as string;

    const approved = await agent
      .post(`/api/v1/work-orders/${workOrderId}/decision`)
      .set('X-CSRF-Token', csrf)
      .send({ decision: 'APPROVED', comment: 'Approved' });
    expect(approved.status).toBe(200);
    expect(approved.body.data.status).toBe('APPROVED');

    const assigned = await agent
      .post(`/api/v1/work-orders/${workOrderId}/assign`)
      .set('X-CSRF-Token', csrf)
      .send({ assignedToId: fixtures.adminId, role: 'TECHNICIAN' });
    expect(assigned.status).toBe(200);

    const started = await agent
      .post(`/api/v1/work-orders/${workOrderId}/start`)
      .set('X-CSRF-Token', csrf)
      .send({});
    expect(started.status).toBe(200);
    expect(started.body.data.status).toBe('IN_PROGRESS');

    const completed = await agent
      .post(`/api/v1/work-orders/${workOrderId}/complete`)
      .set('X-CSRF-Token', csrf)
      .send({ completionNotes: 'Bearing replaced', actualCost: 120, downtimeMinutes: 45 });
    expect(completed.status).toBe(200);
    expect(completed.body.data.status).toBe('PENDING_VERIFICATION');

    const closed = await agent
      .post(`/api/v1/work-orders/${workOrderId}/close`)
      .set('X-CSRF-Token', csrf)
      .send({ comment: 'Verified' });
    expect(closed.status).toBe(200);
    expect(closed.body.data.status).toBe('CLOSED');

    const report = await agent.get(`/api/v1/reports/maintenance?plantId=${fixtures.plantAId}`);
    expect(report.status).toBe(200);
    expect(report.body.data.totals.workOrders).toBeGreaterThanOrEqual(1);
  });

  it('manages safety incidents, hazards, permits and corrective actions', async () => {
    const { agent, csrf } = await login(FIXTURES.adminEmail);

    const incident = await agent
      .post('/api/v1/safety-incidents')
      .set('X-CSRF-Token', csrf)
      .send({
        plantId: fixtures.plantAId,
        type: 'NEAR_MISS',
        severity: 'MEDIUM',
        title: 'Integration near miss',
        description: 'Integration near miss description',
        occurredAt: new Date().toISOString(),
      });
    expect(incident.status).toBe(201);

    const hazard = await agent
      .post('/api/v1/hazards')
      .set('X-CSRF-Token', csrf)
      .send({
        plantId: fixtures.plantAId,
        title: 'Integration hazard',
        description: 'Integration hazard description',
        riskLevel: 'HIGH',
      });
    expect(hazard.status).toBe(201);

    const assessment = await agent
      .post('/api/v1/risk-assessments')
      .set('X-CSRF-Token', csrf)
      .send({
        plantId: fixtures.plantAId,
        hazardId: hazard.body.data.id,
        activity: 'Integration activity',
        likelihood: 3,
        severity: 4,
        controls: 'Integration controls',
      });
    expect(assessment.status).toBe(201);
    expect(assessment.body.data.riskScore).toBe(12);

    const action = await agent
      .post('/api/v1/corrective-actions')
      .set('X-CSRF-Token', csrf)
      .send({
        incidentId: incident.body.data.id,
        description: 'Fix integration issue',
        assignedToId: fixtures.adminId,
      });
    expect(action.status).toBe(201);

    const permit = await agent
      .post('/api/v1/permits')
      .set('X-CSRF-Token', csrf)
      .send({
        plantId: fixtures.plantAId,
        type: 'HOT_WORK',
        description: 'Integration hot work',
        validFrom: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
        validTo: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        submit: true,
      });
    expect(permit.status).toBe(201);
    expect(permit.body.data.status).toBe('PENDING_APPROVAL');

    const permitApproved = await agent
      .post(`/api/v1/permits/${permit.body.data.id}/decision`)
      .set('X-CSRF-Token', csrf)
      .send({ decision: 'APPROVED' });
    expect(permitApproved.status).toBe(200);
    expect(permitApproved.body.data.status).toBe('APPROVED');

    const permitActive = await agent
      .post(`/api/v1/permits/${permit.body.data.id}/activate`)
      .set('X-CSRF-Token', csrf)
      .send({});
    expect(permitActive.status).toBe(200);
    expect(permitActive.body.data.status).toBe('ACTIVE');

    const report = await agent.get(`/api/v1/reports/safety?plantId=${fixtures.plantAId}`);
    expect(report.status).toBe(200);
    expect(report.body.data.totals.incidents).toBeGreaterThanOrEqual(1);
    expect(report.body.data.totals.activePermits).toBeGreaterThanOrEqual(1);
  });

  it('manages employees, attendance, leave and certifications', async () => {
    const { agent, csrf } = await login(FIXTURES.adminEmail);

    const employee = await agent
      .post('/api/v1/employees')
      .set('X-CSRF-Token', csrf)
      .send({
        employeeNo: 'IT-EMP-1',
        plantId: fixtures.plantAId,
        firstName: 'Integration',
        lastName: 'Worker',
        designation: 'Technician',
      });
    expect(employee.status).toBe(201);
    const employeeId = employee.body.data.id as string;

    const attendance = await agent
      .post('/api/v1/attendance')
      .set('X-CSRF-Token', csrf)
      .send({
        employeeId,
        date: new Date().toISOString(),
        status: 'PRESENT',
        checkIn: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
        checkOut: new Date().toISOString(),
      });
    expect(attendance.status).toBe(201);

    const leave = await agent
      .post('/api/v1/leave-requests')
      .set('X-CSRF-Token', csrf)
      .send({
        employeeId,
        type: 'ANNUAL',
        startDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        endDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        reason: 'Integration leave',
      });
    expect(leave.status).toBe(201);

    const decision = await agent
      .post(`/api/v1/leave-requests/${leave.body.data.id}/decision`)
      .set('X-CSRF-Token', csrf)
      .send({ decision: 'APPROVED' });
    expect(decision.status).toBe(200);
    expect(decision.body.data.status).toBe('APPROVED');

    const certification = await agent
      .post('/api/v1/certifications')
      .set('X-CSRF-Token', csrf)
      .send({
        employeeId,
        name: 'Integration Safety Certification',
        issuedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      });
    expect(certification.status).toBe(201);

    const report = await agent.get(`/api/v1/reports/attendance?plantId=${fixtures.plantAId}`);
    expect(report.status).toBe(200);
    expect(report.body.data.totals.records).toBeGreaterThanOrEqual(1);
  });

  it('uploads, versions and approves documents', async () => {
    const { agent, csrf } = await login(FIXTURES.adminEmail);

    const category = await agent
      .post('/api/v1/document-categories')
      .set('X-CSRF-Token', csrf)
      .send({ code: 'IT-DOC-CAT', name: 'Integration Documents' });
    expect(category.status).toBe(201);

    const document = await agent
      .post('/api/v1/documents')
      .set('X-CSRF-Token', csrf)
      .send({
        code: 'IT-DOC-1',
        title: 'Integration Document',
        categoryId: category.body.data.id,
        storageKey: 'integration/it-doc-1.pdf',
        fileName: 'it-doc-1.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 2048,
        submit: true,
      });
    expect(document.status).toBe(201);
    expect(document.body.data.status).toBe('PENDING_APPROVAL');
    expect(document.body.data.sizeBytes).toBe(2048);

    const approved = await agent
      .post(`/api/v1/documents/${document.body.data.id}/decision`)
      .set('X-CSRF-Token', csrf)
      .send({ decision: 'APPROVED' });
    expect(approved.status).toBe(200);
    expect(approved.body.data.status).toBe('APPROVED');

    const version = await agent
      .post(`/api/v1/documents/${document.body.data.id}/versions`)
      .set('X-CSRF-Token', csrf)
      .send({
        storageKey: 'integration/it-doc-1-v2.pdf',
        fileName: 'it-doc-1-v2.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 4096,
      });
    expect(version.status).toBe(201);
    expect(version.body.data.version).toBe(2);

    const content = Buffer.from('hello powerplant 360');
    const upload = await agent
      .put(`/api/v1/documents/${document.body.data.id}/content`)
      .set('X-CSRF-Token', csrf)
      .set('Content-Type', 'application/octet-stream')
      .set('X-File-Name', 'it-doc-content.bin')
      .set('X-Mime-Type', 'application/octet-stream')
      .send(content);
    expect(upload.status).toBe(201);
    expect(upload.body.data.version).toBe(3);
    expect(upload.body.data.fileName).toBe('it-doc-content.bin');
    expect(upload.body.data.sizeBytes).toBe(content.length);

    const download = await agent.get(`/api/v1/documents/${document.body.data.id}/content`);
    expect(download.status).toBe(200);
    expect(download.headers['content-type']).toContain('application/octet-stream');
    expect(Buffer.from(download.body).toString()).toBe('hello powerplant 360');
  });

  it('handles settings, workflows, notifications and global search', async () => {
    const { agent, csrf } = await login(FIXTURES.adminEmail);

    const setting = await agent
      .put('/api/v1/settings/integration.feature')
      .set('X-CSRF-Token', csrf)
      .send({ value: { enabled: true }, description: 'Integration feature flag' });
    expect(setting.status).toBe(200);
    expect(setting.body.data.value.enabled).toBe(true);

    const fetched = await agent.get('/api/v1/settings/integration.feature');
    expect(fetched.status).toBe(200);

    const definition = await agent
      .post('/api/v1/workflow-definitions')
      .set('X-CSRF-Token', csrf)
      .send({
        code: 'IT-APPROVAL',
        name: 'Integration Approval',
        entityType: 'WorkOrder',
        steps: [{ order: 1, name: 'Manager approval', isFinal: true }],
      });
    expect(definition.status).toBe(201);

    const workflows = await agent.get(`/api/v1/workflows?entityType=WorkOrder`);
    expect(workflows.status).toBe(200);

    const workOrder = await prisma.workOrder.findFirst({
      where: { plantId: fixtures.plantAId },
      select: { id: true },
    });
    expect(workOrder).toBeTruthy();

    const instance = await agent
      .post('/api/v1/workflows')
      .set('X-CSRF-Token', csrf)
      .send({
        definitionId: definition.body.data.id,
        entityType: 'WorkOrder',
        entityId: workOrder!.id,
      });
    expect(instance.status).toBe(201);
    expect(instance.body.data.status).toBe('PENDING');

    const decided = await agent
      .post(`/api/v1/workflows/${instance.body.data.id}/decision`)
      .set('X-CSRF-Token', csrf)
      .send({ decision: 'APPROVED', comment: 'Approved in test' });
    expect(decided.status).toBe(200);
    expect(decided.body.data.status).toBe('APPROVED');

    const notifications = await agent.get('/api/v1/notifications');
    expect(notifications.status).toBe(200);
    expect(Array.isArray(notifications.body.data)).toBe(true);

    const unread = await agent.get('/api/v1/notifications/unread-count');
    expect(unread.status).toBe(200);
    expect(unread.body.data.unread).toBeGreaterThanOrEqual(0);

    const search = await agent.get('/api/v1/search?q=Integration');
    expect(search.status).toBe(200);
    expect(search.body.data.results.length).toBeGreaterThan(0);

    const inventoryReport = await agent.get('/api/v1/reports/inventory');
    expect(inventoryReport.status).toBe(200);
    expect(inventoryReport.body.data.totals.activeItems).toBeGreaterThanOrEqual(1);
  });
});
