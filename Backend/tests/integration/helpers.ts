import { expect } from 'vitest';
import type { Response } from 'supertest';
import { prisma } from '../../src/lib/prisma.ts';
import { hashPassword } from '../../src/lib/password.ts';
import {
  ALL_PERMISSION_KEYS,
  PERMISSION_DEFINITIONS,
  ROLE_DEFINITIONS,
} from '../../src/config/permissions.ts';

export const INTEGRATION_ENABLED = Boolean(process.env.TEST_DATABASE_URL?.trim());

export const INTEGRATION_PASSWORD = 'Integration!Pass123';

export const FIXTURES = {
  plantA: 'IT-GTPP',
  plantB: 'IT-KHPS',
  adminEmail: 'it.admin@powerplant360.local',
  operatorEmail: 'it.operator@powerplant360.local',
  auditorEmail: 'it.auditor@powerplant360.local',
};

export async function resetDatabase(): Promise<void> {
  const tables = await prisma.$queryRaw<Array<{ tablename: string }>>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'
  `;

  if (tables.length === 0) return;

  const list = tables.map((table) => `"${table.tablename}"`).join(', ');
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE`);
}

export interface Fixtures {
  plantAId: string;
  plantBId: string;
  unitAId: string;
  operatorId: string;
  auditorId: string;
  adminId: string;
}

async function seedAccessCatalog(): Promise<Map<string, string>> {
  await prisma.permission.createMany({
    data: PERMISSION_DEFINITIONS,
    skipDuplicates: true,
  });

  const permissions = await prisma.permission.findMany({ select: { id: true, key: true } });
  const permissionIds = new Map(permissions.map((permission) => [permission.key, permission.id]));

  await prisma.role.createMany({
    data: ROLE_DEFINITIONS.map((definition) => ({
      code: definition.code,
      name: definition.name,
      description: definition.description,
      isSystem: true,
    })),
    skipDuplicates: true,
  });

  const roles = await prisma.role.findMany({ select: { id: true, code: true } });
  const roleIds = new Map(roles.map((role) => [role.code, role.id]));

  const rolePermissions = ROLE_DEFINITIONS.flatMap((definition) => {
    const keys = definition.permissions[0] === '*' ? ALL_PERMISSION_KEYS : definition.permissions;
    return keys.map((key) => ({
      roleId: roleIds.get(definition.code)!,
      permissionId: permissionIds.get(key)!,
    }));
  });

  await prisma.rolePermission.createMany({ data: rolePermissions, skipDuplicates: true });

  return roleIds;
}

export async function seedFixtures(): Promise<Fixtures> {
  await resetDatabase();
  const roleIds = await seedAccessCatalog();
  const passwordHash = await hashPassword(INTEGRATION_PASSWORD);

  const plantA = await prisma.plant.create({
    data: {
      code: FIXTURES.plantA,
      name: 'Integration Thermal Plant',
      type: 'THERMAL',
      installedCapacityMw: 120,
      timezone: 'UTC',
    },
  });

  const plantB = await prisma.plant.create({
    data: {
      code: FIXTURES.plantB,
      name: 'Integration Hydro Plant',
      type: 'HYDRO',
      installedCapacityMw: 80,
      timezone: 'UTC',
    },
  });

  const unitA = await prisma.unit.create({
    data: {
      plantId: plantA.id,
      code: 'U1',
      name: 'Integration Unit 1',
      capacityMw: 120,
      status: 'RUNNING',
    },
  });

  await prisma.unit.create({
    data: {
      plantId: plantB.id,
      code: 'U1',
      name: 'Integration Hydro Unit 1',
      capacityMw: 80,
      status: 'RUNNING',
    },
  });

  const admin = await prisma.user.create({
    data: {
      email: FIXTURES.adminEmail,
      passwordHash,
      firstName: 'Integration',
      lastName: 'Admin',
      status: 'ACTIVE',
      emailVerified: true,
      roles: { create: [{ roleId: roleIds.get('SUPER_ADMIN')! }] },
    },
  });

  const operator = await prisma.user.create({
    data: {
      email: FIXTURES.operatorEmail,
      passwordHash,
      firstName: 'Integration',
      lastName: 'Operator',
      status: 'ACTIVE',
      emailVerified: true,
      roles: { create: [{ roleId: roleIds.get('OPERATOR')! }] },
      plantAccess: { create: [{ plantId: plantA.id }] },
    },
  });

  const auditor = await prisma.user.create({
    data: {
      email: FIXTURES.auditorEmail,
      passwordHash,
      firstName: 'Integration',
      lastName: 'Auditor',
      status: 'ACTIVE',
      emailVerified: true,
      roles: { create: [{ roleId: roleIds.get('AUDITOR')! }] },
      plantAccess: {
        create: [{ plantId: plantA.id }, { plantId: plantB.id }],
      },
    },
  });

  return {
    plantAId: plantA.id,
    plantBId: plantB.id,
    unitAId: unitA.id,
    operatorId: operator.id,
    auditorId: auditor.id,
    adminId: admin.id,
  };
}

export function csrfTokenFrom(response: Response): string {
  const cookies = response.headers['set-cookie'] as unknown as string[] | undefined;
  const cookie = cookies?.find((value) => value.startsWith('pp360_csrf='));
  expect(cookie, 'CSRF cookie should be set').toBeDefined();
  return decodeURIComponent(cookie!.split(';')[0]!.split('=')[1]!);
}
