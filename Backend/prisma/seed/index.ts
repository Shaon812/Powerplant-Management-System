import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client.ts';
import { hashPassword } from '../../src/lib/password.ts';
import {
  ALL_PERMISSION_KEYS,
  PERMISSION_DEFINITIONS,
  ROLE_DEFINITIONS,
} from '../../src/config/permissions.ts';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is required to seed the database');
}

if (process.env.NODE_ENV === 'production' && process.env.SEED_ALLOW_PRODUCTION !== 'true') {
  throw new Error(
    'Refusing to run the demo seed in production. Set SEED_ALLOW_PRODUCTION=true only if you intend to reset demo credentials.',
  );
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD ?? 'PowerPlant360!Demo';

async function seedPermissions(): Promise<Map<string, string>> {
  for (const permission of PERMISSION_DEFINITIONS) {
    await prisma.permission.upsert({
      where: { key: permission.key },
      update: {
        resource: permission.resource,
        action: permission.action,
        description: permission.description,
      },
      create: permission,
    });
  }

  const rows = await prisma.permission.findMany({ select: { id: true, key: true } });
  return new Map(rows.map((row) => [row.key, row.id]));
}

async function seedRoles(permissionIds: Map<string, string>): Promise<Map<string, string>> {
  const roleIds = new Map<string, string>();

  for (const definition of ROLE_DEFINITIONS) {
    const role = await prisma.role.upsert({
      where: { code: definition.code },
      update: { name: definition.name, description: definition.description, isSystem: true },
      create: {
        code: definition.code,
        name: definition.name,
        description: definition.description,
        isSystem: true,
      },
    });

    const keys = definition.permissions[0] === '*' ? ALL_PERMISSION_KEYS : definition.permissions;
    const ids = keys
      .map((key) => permissionIds.get(key))
      .filter((id): id is string => typeof id === 'string');

    await prisma.$transaction([
      prisma.rolePermission.deleteMany({ where: { roleId: role.id } }),
      prisma.rolePermission.createMany({
        data: ids.map((permissionId) => ({ roleId: role.id, permissionId })),
        skipDuplicates: true,
      }),
    ]);

    roleIds.set(role.code, role.id);
  }

  return roleIds;
}

interface DemoPlant {
  code: string;
  name: string;
  type: 'THERMAL' | 'HYDRO';
  location: string;
  country: string;
  timezone: string;
  installedCapacityMw: number;
  commissionedAt: Date;
  description: string;
  units: Array<{
    code: string;
    name: string;
    capacityMw: number;
    status: 'RUNNING' | 'STANDBY' | 'SHUTDOWN';
  }>;
}

const DEMO_PLANTS: DemoPlant[] = [
  {
    code: 'GTPP',
    name: 'Ghorashal Thermal Power Plant',
    type: 'THERMAL',
    location: 'Ghorashal, Narsingdi',
    country: 'Bangladesh',
    timezone: 'Asia/Dhaka',
    installedCapacityMw: 400,
    commissionedAt: new Date('2007-03-01'),
    description: 'Combined thermal generation site used for PowerPlant360 demos.',
    units: [
      { code: 'U1', name: 'Unit 1', capacityMw: 150, status: 'RUNNING' },
      { code: 'U2', name: 'Unit 2', capacityMw: 150, status: 'RUNNING' },
      { code: 'U3', name: 'Unit 3', capacityMw: 100, status: 'STANDBY' },
    ],
  },
  {
    code: 'KHPS',
    name: 'Kaptai Hydro Power Station',
    type: 'HYDRO',
    location: 'Kaptai, Rangamati',
    country: 'Bangladesh',
    timezone: 'Asia/Dhaka',
    installedCapacityMw: 230,
    commissionedAt: new Date('1962-01-01'),
    description: 'Reservoir hydro station with five generating units.',
    units: [
      { code: 'U1', name: 'Unit 1', capacityMw: 50, status: 'RUNNING' },
      { code: 'U2', name: 'Unit 2', capacityMw: 50, status: 'RUNNING' },
      { code: 'U3', name: 'Unit 3', capacityMw: 50, status: 'STANDBY' },
      { code: 'U4', name: 'Unit 4', capacityMw: 40, status: 'SHUTDOWN' },
      { code: 'U5', name: 'Unit 5', capacityMw: 40, status: 'RUNNING' },
    ],
  },
];

const DEPARTMENT_TEMPLATES = [
  { suffix: 'OPS', name: 'Operations' },
  { suffix: 'MNT', name: 'Maintenance' },
  { suffix: 'SAF', name: 'Safety & Compliance' },
  { suffix: 'HR', name: 'Human Resources' },
  { suffix: 'PRC', name: 'Procurement' },
  { suffix: 'INV', name: 'Inventory & Warehouse' },
];

const CATEGORY_TEMPLATES = [
  { code: 'TURBINE', name: 'Steam Turbine', description: 'Steam turbine and auxiliaries' },
  { code: 'GENERATOR', name: 'Generator', description: 'Synchronous generator and excitation' },
  { code: 'BOILER', name: 'Boiler', description: 'Boiler pressure parts and burners' },
  { code: 'PUMP', name: 'Pump', description: 'Feedwater, cooling, and circulation pumps' },
  { code: 'TRANSFORMER', name: 'Transformer', description: 'Generator and station transformers' },
  { code: 'VALVE', name: 'Valve', description: 'Isolation and control valves' },
];

const EQUIPMENT_TEMPLATES = [
  { suffix: 'TRB', name: 'Steam Turbine', category: 'TURBINE', criticality: 'CRITICAL' },
  { suffix: 'GEN', name: 'Generator', category: 'GENERATOR', criticality: 'CRITICAL' },
  { suffix: 'BLR', name: 'Boiler', category: 'BOILER', criticality: 'HIGH' },
  { suffix: 'FWP', name: 'Feedwater Pump', category: 'PUMP', criticality: 'HIGH' },
];

interface DemoUser {
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
  plants: string[];
  departmentSuffix: string;
  designation: string;
  phone: string;
}

const DEMO_USERS: DemoUser[] = [
  {
    email: 'admin@powerplant360.local',
    firstName: 'Ayesha',
    lastName: 'Rahman',
    roles: ['SUPER_ADMIN'],
    plants: [],
    departmentSuffix: 'OPS',
    designation: 'Platform Administrator',
    phone: '+8801700000001',
  },
  {
    email: 'plant.manager@powerplant360.local',
    firstName: 'Mahmud',
    lastName: 'Hasan',
    roles: ['PLANT_MANAGER'],
    plants: ['GTPP'],
    departmentSuffix: 'OPS',
    designation: 'Plant Manager',
    phone: '+8801700000002',
  },
  {
    email: 'ops.manager@powerplant360.local',
    firstName: 'Nusrat',
    lastName: 'Jahan',
    roles: ['OPERATIONS_MANAGER'],
    plants: ['GTPP', 'KHPS'],
    departmentSuffix: 'OPS',
    designation: 'Operations Manager',
    phone: '+8801700000003',
  },
  {
    email: 'shift.supervisor@powerplant360.local',
    firstName: 'Rafiq',
    lastName: 'Islam',
    roles: ['SHIFT_SUPERVISOR'],
    plants: ['GTPP'],
    departmentSuffix: 'OPS',
    designation: 'Shift Supervisor',
    phone: '+8801700000004',
  },
  {
    email: 'operator@powerplant360.local',
    firstName: 'Sabbir',
    lastName: 'Ahmed',
    roles: ['OPERATOR'],
    plants: ['GTPP'],
    departmentSuffix: 'OPS',
    designation: 'Control Room Operator',
    phone: '+8801700000005',
  },
  {
    email: 'maintenance.manager@powerplant360.local',
    firstName: 'Farhana',
    lastName: 'Akter',
    roles: ['MAINTENANCE_MANAGER'],
    plants: ['GTPP', 'KHPS'],
    departmentSuffix: 'MNT',
    designation: 'Maintenance Manager',
    phone: '+8801700000006',
  },
  {
    email: 'maintenance.engineer@powerplant360.local',
    firstName: 'Imran',
    lastName: 'Kabir',
    roles: ['MAINTENANCE_ENGINEER'],
    plants: ['GTPP'],
    departmentSuffix: 'MNT',
    designation: 'Mechanical Maintenance Engineer',
    phone: '+8801700000007',
  },
  {
    email: 'technician@powerplant360.local',
    firstName: 'Jamal',
    lastName: 'Uddin',
    roles: ['TECHNICIAN'],
    plants: ['GTPP'],
    departmentSuffix: 'MNT',
    designation: 'Senior Technician',
    phone: '+8801700000008',
  },
  {
    email: 'inventory.manager@powerplant360.local',
    firstName: 'Shirin',
    lastName: 'Sultana',
    roles: ['INVENTORY_MANAGER'],
    plants: ['GTPP', 'KHPS'],
    departmentSuffix: 'INV',
    designation: 'Inventory Manager',
    phone: '+8801700000009',
  },
  {
    email: 'procurement.officer@powerplant360.local',
    firstName: 'Tanvir',
    lastName: 'Alam',
    roles: ['PROCUREMENT_OFFICER'],
    plants: ['GTPP', 'KHPS'],
    departmentSuffix: 'PRC',
    designation: 'Procurement Officer',
    phone: '+8801700000010',
  },
  {
    email: 'safety.officer@powerplant360.local',
    firstName: 'Rehana',
    lastName: 'Karim',
    roles: ['SAFETY_OFFICER'],
    plants: ['GTPP', 'KHPS'],
    departmentSuffix: 'SAF',
    designation: 'Safety Officer',
    phone: '+8801700000011',
  },
  {
    email: 'hr.officer@powerplant360.local',
    firstName: 'Mizanur',
    lastName: 'Rahman',
    roles: ['HR_OFFICER'],
    plants: ['GTPP', 'KHPS'],
    departmentSuffix: 'HR',
    designation: 'HR Officer',
    phone: '+8801700000012',
  },
  {
    email: 'auditor@powerplant360.local',
    firstName: 'Nadia',
    lastName: 'Hossain',
    roles: ['AUDITOR'],
    plants: ['GTPP', 'KHPS'],
    departmentSuffix: 'SAF',
    designation: 'Internal Auditor',
    phone: '+8801700000013',
  },
];

async function seedPlants(): Promise<Map<string, string>> {
  const plantIds = new Map<string, string>();

  for (const plant of DEMO_PLANTS) {
    const record = await prisma.plant.upsert({
      where: { code: plant.code },
      update: {
        name: plant.name,
        type: plant.type,
        location: plant.location,
        country: plant.country,
        timezone: plant.timezone,
        installedCapacityMw: plant.installedCapacityMw,
        commissionedAt: plant.commissionedAt,
        description: plant.description,
      },
      create: {
        code: plant.code,
        name: plant.name,
        type: plant.type,
        location: plant.location,
        country: plant.country,
        timezone: plant.timezone,
        installedCapacityMw: plant.installedCapacityMw,
        commissionedAt: plant.commissionedAt,
        description: plant.description,
      },
    });

    plantIds.set(plant.code, record.id);

    for (const unit of plant.units) {
      await prisma.unit.upsert({
        where: { plantId_code: { plantId: record.id, code: unit.code } },
        update: { name: unit.name, capacityMw: unit.capacityMw, status: unit.status },
        create: {
          plantId: record.id,
          code: unit.code,
          name: unit.name,
          capacityMw: unit.capacityMw,
          status: unit.status,
        },
      });
    }
  }

  return plantIds;
}

async function seedDepartments(plantIds: Map<string, string>): Promise<Map<string, string>> {
  const departmentIds = new Map<string, string>();

  for (const plant of DEMO_PLANTS) {
    const plantId = plantIds.get(plant.code)!;
    for (const template of DEPARTMENT_TEMPLATES) {
      const code = `${plant.code}-${template.suffix}`;
      const department = await prisma.department.upsert({
        where: { code },
        update: { name: `${template.name} - ${plant.code}`, plantId },
        create: {
          code,
          name: `${template.name} - ${plant.code}`,
          description: `${template.name} department at ${plant.name}`,
          plantId,
        },
      });
      departmentIds.set(code, department.id);
    }
  }

  return departmentIds;
}

async function seedCategories(): Promise<Map<string, string>> {
  const categoryIds = new Map<string, string>();

  for (const category of CATEGORY_TEMPLATES) {
    const record = await prisma.equipmentCategory.upsert({
      where: { code: category.code },
      update: { name: category.name, description: category.description },
      create: category,
    });
    categoryIds.set(category.code, record.id);
  }

  return categoryIds;
}

async function seedEquipment(
  plantIds: Map<string, string>,
  categoryIds: Map<string, string>,
): Promise<void> {
  for (const plant of DEMO_PLANTS) {
    const plantId = plantIds.get(plant.code)!;
    const units = await prisma.unit.findMany({ where: { plantId }, orderBy: { code: 'asc' } });

    for (const unit of units) {
      for (const template of EQUIPMENT_TEMPLATES) {
        const systemCode = `${unit.code}-${template.suffix}`;
        const system = await prisma.plantSystem.upsert({
          where: { unitId_code: { unitId: unit.id, code: systemCode } },
          update: { name: `${template.name} System` },
          create: {
            unitId: unit.id,
            code: systemCode,
            name: `${template.name} System`,
            description: `${template.name} system for ${plant.code} ${unit.name}`,
          },
        });

        await prisma.equipment.upsert({
          where: { code: `${plant.code}-${systemCode}` },
          update: { name: `${template.name} ${plant.code}-${unit.code}` },
          create: {
            plantId,
            unitId: unit.id,
            systemId: system.id,
            categoryId: categoryIds.get(template.category)!,
            code: `${plant.code}-${systemCode}`,
            name: `${template.name} ${plant.code}-${unit.code}`,
            manufacturer: 'Demo Manufacturer',
            criticality: template.criticality as 'CRITICAL' | 'HIGH',
            condition: 'GOOD',
            status: 'OPERATIONAL',
            installedAt: plant.commissionedAt,
            notes: 'Seeded demo asset',
          },
        });
      }
    }
  }
}

async function seedUsers(
  roleIds: Map<string, string>,
  plantIds: Map<string, string>,
  departmentIds: Map<string, string>,
): Promise<void> {
  const passwordHash = await hashPassword(DEMO_PASSWORD);

  for (const user of DEMO_USERS) {
    const primaryPlant = user.plants[0] ?? 'GTPP';
    const departmentId = departmentIds.get(`${primaryPlant}-${user.departmentSuffix}`);

    const record = await prisma.user.upsert({
      where: { email: user.email },
      update: {
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        passwordHash,
        status: 'ACTIVE',
        emailVerified: true,
        mustChangePassword: false,
        departmentId: departmentId ?? null,
        deletedAt: null,
      },
      create: {
        email: user.email,
        passwordHash,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        status: 'ACTIVE',
        emailVerified: true,
        mustChangePassword: false,
        departmentId: departmentId ?? null,
      },
    });

    await prisma.$transaction([
      prisma.userRole.deleteMany({ where: { userId: record.id } }),
      prisma.userRole.createMany({
        data: user.roles.map((code) => ({
          userId: record.id,
          roleId: roleIds.get(code)!,
        })),
        skipDuplicates: true,
      }),
      prisma.userPlantAccess.deleteMany({ where: { userId: record.id } }),
      prisma.userPlantAccess.createMany({
        data: user.plants.map((code) => ({
          userId: record.id,
          plantId: plantIds.get(code)!,
        })),
        skipDuplicates: true,
      }),
    ]);

    await prisma.employee.upsert({
      where: {
        employeeNo: `EMP-${user.email
          .split('@')[0]!
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '-')}`,
      },
      update: {
        userId: record.id,
        plantId: plantIds.get(primaryPlant)!,
        departmentId: departmentId ?? null,
        firstName: user.firstName,
        lastName: user.lastName,
        designation: user.designation,
        email: user.email,
        phone: user.phone,
        employmentStatus: 'ACTIVE',
      },
      create: {
        employeeNo: `EMP-${user.email
          .split('@')[0]!
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '-')}`,
        userId: record.id,
        plantId: plantIds.get(primaryPlant)!,
        departmentId: departmentId ?? null,
        firstName: user.firstName,
        lastName: user.lastName,
        designation: user.designation,
        email: user.email,
        phone: user.phone,
        joinedAt: new Date('2020-01-01'),
      },
    });
  }
}

async function seedOperations(plantIds: Map<string, string>): Promise<void> {
  for (const plant of DEMO_PLANTS) {
    const plantId = plantIds.get(plant.code)!;

    for (const [code, name, startTime, endTime] of [
      ['A', 'Shift A', '06:00', '14:00'],
      ['B', 'Shift B', '14:00', '22:00'],
      ['C', 'Shift C', '22:00', '06:00'],
    ] as const) {
      await prisma.shiftDefinition.upsert({
        where: { plantId_code: { plantId, code } },
        update: { name, startTime, endTime },
        create: { plantId, code, name, startTime, endTime },
      });
    }

    await prisma.warehouse.upsert({
      where: { plantId_code: { plantId, code: 'MAIN' } },
      update: { name: 'Main Store' },
      create: {
        plantId,
        code: 'MAIN',
        name: 'Main Store',
        location: plant.location,
      },
    });
  }

  const items = [
    {
      code: 'SP-BEARING-001',
      name: 'Turbine Bearing Set',
      category: 'Mechanical',
      unit: 'set',
      minStock: 2,
      reorderLevel: 4,
      unitCost: 1250,
      isCritical: true,
    },
    {
      code: 'SP-FILTER-001',
      name: 'Lube Oil Filter',
      category: 'Mechanical',
      unit: 'pcs',
      minStock: 10,
      reorderLevel: 20,
      unitCost: 45,
      isCritical: true,
    },
    {
      code: 'SP-GASKET-001',
      name: 'High-Pressure Gasket',
      category: 'Mechanical',
      unit: 'pcs',
      minStock: 15,
      reorderLevel: 30,
      unitCost: 12.5,
      isCritical: false,
    },
    {
      code: 'EL-CABLE-001',
      name: 'Medium Voltage Cable',
      category: 'Electrical',
      unit: 'm',
      minStock: 100,
      reorderLevel: 200,
      unitCost: 8,
      isCritical: false,
    },
  ];

  for (const item of items) {
    await prisma.inventoryItem.upsert({
      where: { code: item.code },
      update: item,
      create: item,
    });
  }

  for (const plant of DEMO_PLANTS) {
    const plantId = plantIds.get(plant.code)!;
    const warehouse = await prisma.warehouse.findUnique({
      where: { plantId_code: { plantId, code: 'MAIN' } },
    });
    if (!warehouse) continue;

    const allItems = await prisma.inventoryItem.findMany();
    for (const item of allItems) {
      await prisma.inventoryStock.upsert({
        where: { warehouseId_itemId: { warehouseId: warehouse.id, itemId: item.id } },
        update: {},
        create: {
          warehouseId: warehouse.id,
          itemId: item.id,
          quantity: 25,
          reservedQuantity: 0,
        },
      });
    }
  }
}

async function seedSettings(): Promise<void> {
  const settings = [
    { key: 'platform.name', value: { name: 'PowerPlant360' } },
    { key: 'platform.currency', value: { code: 'USD' } },
    { key: 'platform.timezone', value: { timezone: 'Asia/Dhaka' } },
    {
      key: 'security.passwordPolicy',
      value: { minLength: 12, requireUppercase: true, requireNumber: true, requireSymbol: true },
    },
  ];

  for (const setting of settings) {
    await prisma.systemSetting.upsert({
      where: { key: setting.key },
      update: { value: setting.value },
      create: { key: setting.key, value: setting.value },
    });
  }
}

async function main(): Promise<void> {
  console.log('Seeding permissions and roles...');
  const permissionIds = await seedPermissions();
  const roleIds = await seedRoles(permissionIds);

  console.log('Seeding demo plants, units, and departments...');
  const plantIds = await seedPlants();
  const departmentIds = await seedDepartments(plantIds);

  console.log('Seeding equipment categories and assets...');
  const categoryIds = await seedCategories();
  await seedEquipment(plantIds, categoryIds);

  console.log('Seeding demo users, roles, and plant scope...');
  await seedUsers(roleIds, plantIds, departmentIds);

  console.log('Seeding shifts, warehouses, and inventory...');
  await seedOperations(plantIds);
  await seedSettings();

  console.log('\nSeed complete.');
  console.log(`Demo password for all seeded users: ${DEMO_PASSWORD}`);
  console.log('Demo accounts:');
  for (const user of DEMO_USERS) {
    console.log(`  ${user.email}  ->  ${user.roles.join(', ')}`);
  }
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
