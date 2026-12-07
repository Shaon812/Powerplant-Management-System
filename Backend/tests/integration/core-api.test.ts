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

describeIntegration('API integration', () => {
  let app: Express;
  let fixtures: Fixtures;

  beforeAll(async () => {
    app = await createApp();
    fixtures = await seedFixtures();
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

  it('reports liveness and readiness', async () => {
    const live = await request(app).get('/api/v1/health/live');
    expect(live.status).toBe(200);

    const ready = await request(app).get('/api/v1/health/ready');
    expect(ready.status).toBe(200);
    expect(ready.body.checks.database).toBe(true);
  });

  it('rejects invalid credentials', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: FIXTURES.adminEmail, password: 'wrong-password' });

    expect(response.status).toBe(401);
    expect(response.body.code).toBe('UNAUTHORIZED');
  });

  it('returns the authenticated operator with roles and plant scope', async () => {
    const { agent } = await login(FIXTURES.operatorEmail);
    const response = await agent.get('/api/v1/auth/me');

    expect(response.status).toBe(200);
    expect(response.body.data.user.roles).toContain('OPERATOR');
    expect(response.body.data.user.plantIds).toEqual([fixtures.plantAId]);
  });

  it('scopes plant listings and rejects out-of-scope plant access', async () => {
    const { agent } = await login(FIXTURES.operatorEmail);

    const list = await agent.get('/api/v1/plants');
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0].code).toBe(FIXTURES.plantA);

    const denied = await agent.get(`/api/v1/plants/${fixtures.plantBId}`);
    expect(denied.status).toBe(403);
    expect(denied.body.code).toBe('FORBIDDEN');
  });

  it('blocks users without the user:read permission', async () => {
    const { agent } = await login(FIXTURES.operatorEmail);
    const response = await agent.get('/api/v1/users');
    expect(response.status).toBe(403);
  });

  it('requires a CSRF token on authenticated writes', async () => {
    const { agent } = await login(FIXTURES.adminEmail);

    const response = await agent
      .post('/api/v1/units')
      .send({ plantId: fixtures.plantAId, code: 'NO-CSRF', name: 'No CSRF', capacityMw: 10 });

    expect(response.status).toBe(403);
    expect(response.body.detail).toMatch(/CSRF/i);
  });

  it('creates a unit with CSRF and records an audit entry', async () => {
    const { agent, csrf } = await login(FIXTURES.adminEmail);

    const created = await agent
      .post('/api/v1/units')
      .set('X-CSRF-Token', csrf)
      .send({ plantId: fixtures.plantAId, code: 'U2', name: 'Integration Unit 2', capacityMw: 60 });

    expect(created.status).toBe(201);
    expect(created.body.data.code).toBe('U2');

    const audit = await agent.get('/api/v1/audit-logs?action=unit.created');
    expect(audit.status).toBe(200);
    expect(audit.body.data.some((entry: { entityId: string }) => entry.entityId === created.body.data.id)).toBe(
      true,
    );
  });

  it('creates equipment categories and equipment with validated relations', async () => {
    const { agent, csrf } = await login(FIXTURES.adminEmail);

    const category = await agent
      .post('/api/v1/equipment-categories')
      .set('X-CSRF-Token', csrf)
      .send({ code: 'IT-PUMP', name: 'Integration Pump' });

    expect(category.status).toBe(201);

    const equipment = await agent
      .post('/api/v1/equipment')
      .set('X-CSRF-Token', csrf)
      .send({
        plantId: fixtures.plantAId,
        unitId: fixtures.unitAId,
        categoryId: category.body.data.id,
        code: 'IT-PUMP-01',
        name: 'Integration Feed Pump',
        criticality: 'HIGH',
      });

    expect(equipment.status).toBe(201);
    expect(equipment.body.data.unitId).toBe(fixtures.unitAId);
    expect(equipment.body.data.statusHistory.length).toBeGreaterThan(0);

    const invalid = await agent
      .post('/api/v1/equipment')
      .set('X-CSRF-Token', csrf)
      .send({
        plantId: fixtures.plantAId,
        unitId: '00000000-0000-7000-8000-000000000000',
        categoryId: category.body.data.id,
        code: 'IT-PUMP-02',
        name: 'Invalid Equipment',
      });

    expect(invalid.status).toBe(422);
  });

  it('returns a plant-scoped dashboard', async () => {
    const { agent } = await login(FIXTURES.operatorEmail);
    const response = await agent.get('/api/v1/dashboard/overview');

    expect(response.status).toBe(200);
    expect(response.body.data.plants.total).toBe(1);
    expect(response.body.data.scope.plantIds).toEqual([fixtures.plantAId]);
  });

  it('refreshes a session and logs out', async () => {
    const { agent } = await login(FIXTURES.operatorEmail);

    const refreshed = await agent.post('/api/v1/auth/refresh').send({});
    expect(refreshed.status).toBe(200);
    expect(refreshed.headers['set-cookie']).toBeDefined();

    const me = await agent.get('/api/v1/auth/me');
    expect(me.status).toBe(200);

    const logout = await agent.post('/api/v1/auth/logout').send({});
    expect(logout.status).toBe(204);

    const afterLogout = await agent.get('/api/v1/auth/me');
    expect(afterLogout.status).toBe(401);
  });
});
