import { hasPermission } from '../../lib/access.ts';
import { prisma } from '../../lib/prisma.ts';
import { allowedPlantIds } from '../../middleware/plant-scope.ts';
import type { AuthUser } from '../../types/auth.ts';
import type { SearchQuery } from './search.validation.ts';

export interface SearchResult {
  type: string;
  id: string;
  title: string;
  subtitle?: string | null;
  plantId?: string | null;
}

const ALL_TYPES = [
  'plants',
  'units',
  'equipment',
  'inventory-items',
  'work-orders',
  'documents',
  'employees',
  'suppliers',
] as const;

type SearchType = (typeof ALL_TYPES)[number];

const TYPE_PERMISSIONS: Record<SearchType, string> = {
  plants: 'plant:read',
  units: 'unit:read',
  equipment: 'equipment:read',
  'inventory-items': 'inventory:read',
  'work-orders': 'work_order:read',
  documents: 'document:read',
  employees: 'employee:read',
  suppliers: 'supplier:read',
};

export async function globalSearch(actor: AuthUser, query: SearchQuery) {
  const requested = query.types
    ? (query.types.split(',').map((value) => value.trim()) as SearchType[])
    : [...ALL_TYPES];

  const permitted = requested.filter(
    (type) => ALL_TYPES.includes(type) && hasPermission(actor, TYPE_PERMISSIONS[type]),
  );

  const plantIds = allowedPlantIds(actor);
  const plantFilter = plantIds === null ? {} : { id: { in: plantIds } };
  const plantRelationFilter = plantIds === null ? {} : { plantId: { in: plantIds } };
  const contains = (value: string) => ({ contains: value, mode: 'insensitive' as const });
  const take = query.limit;

  const searches: Array<Promise<SearchResult[]>> = [];

  if (permitted.includes('plants')) {
    searches.push(
      prisma.plant
        .findMany({
          where: {
            deletedAt: null,
            ...plantFilter,
            OR: [{ code: contains(query.q) }, { name: contains(query.q) }],
          },
          select: { id: true, code: true, name: true },
          take,
        })
        .then((rows) =>
          rows.map((row) => ({
            type: 'plant',
            id: row.id,
            title: row.name,
            subtitle: row.code,
            plantId: row.id,
          })),
        ),
    );
  }

  if (permitted.includes('units')) {
    searches.push(
      prisma.unit
        .findMany({
          where: {
            ...plantRelationFilter,
            OR: [{ code: contains(query.q) }, { name: contains(query.q) }],
          },
          select: { id: true, code: true, name: true, plantId: true, status: true },
          take,
        })
        .then((rows) =>
          rows.map((row) => ({
            type: 'unit',
            id: row.id,
            title: row.name,
            subtitle: `${row.code} · ${row.status}`,
            plantId: row.plantId,
          })),
        ),
    );
  }

  if (permitted.includes('equipment')) {
    searches.push(
      prisma.equipment
        .findMany({
          where: {
            deletedAt: null,
            ...plantRelationFilter,
            OR: [
              { code: contains(query.q) },
              { name: contains(query.q) },
              { serialNumber: contains(query.q) },
            ],
          },
          select: { id: true, code: true, name: true, plantId: true, status: true },
          take,
        })
        .then((rows) =>
          rows.map((row) => ({
            type: 'equipment',
            id: row.id,
            title: row.name,
            subtitle: `${row.code} · ${row.status}`,
            plantId: row.plantId,
          })),
        ),
    );
  }

  if (permitted.includes('inventory-items')) {
    searches.push(
      prisma.inventoryItem
        .findMany({
          where: {
            OR: [
              { code: contains(query.q) },
              { name: contains(query.q) },
              { description: contains(query.q) },
            ],
          },
          select: { id: true, code: true, name: true, category: true },
          take,
        })
        .then((rows) =>
          rows.map((row) => ({
            type: 'inventory-item',
            id: row.id,
            title: row.name,
            subtitle: `${row.code} · ${row.category}`,
          })),
        ),
    );
  }

  if (permitted.includes('work-orders')) {
    searches.push(
      prisma.workOrder
        .findMany({
          where: {
            ...plantRelationFilter,
            OR: [{ code: contains(query.q) }, { title: contains(query.q) }],
          },
          select: { id: true, code: true, title: true, plantId: true, status: true },
          take,
        })
        .then((rows) =>
          rows.map((row) => ({
            type: 'work-order',
            id: row.id,
            title: row.title,
            subtitle: `${row.code} · ${row.status}`,
            plantId: row.plantId,
          })),
        ),
    );
  }

  if (permitted.includes('documents')) {
    searches.push(
      prisma.document
        .findMany({
          where: {
            deletedAt: null,
            OR: [
              { code: contains(query.q) },
              { title: contains(query.q) },
              { description: contains(query.q) },
            ],
          },
          select: { id: true, code: true, title: true, status: true },
          take,
        })
        .then((rows) =>
          rows.map((row) => ({
            type: 'document',
            id: row.id,
            title: row.title,
            subtitle: `${row.code} · ${row.status}`,
          })),
        ),
    );
  }

  if (permitted.includes('employees')) {
    searches.push(
      prisma.employee
        .findMany({
          where: {
            deletedAt: null,
            ...(plantIds === null ? {} : { plantId: { in: plantIds } }),
            OR: [
              { employeeNo: contains(query.q) },
              { firstName: contains(query.q) },
              { lastName: contains(query.q) },
              { designation: contains(query.q) },
            ],
          },
          select: {
            id: true,
            employeeNo: true,
            firstName: true,
            lastName: true,
            designation: true,
            plantId: true,
          },
          take,
        })
        .then((rows) =>
          rows.map((row) => ({
            type: 'employee',
            id: row.id,
            title: `${row.firstName} ${row.lastName}`,
            subtitle: `${row.employeeNo} · ${row.designation}`,
            plantId: row.plantId,
          })),
        ),
    );
  }

  if (permitted.includes('suppliers')) {
    searches.push(
      prisma.supplier
        .findMany({
          where: {
            OR: [
              { code: contains(query.q) },
              { name: contains(query.q) },
              { email: contains(query.q) },
            ],
          },
          select: { id: true, code: true, name: true },
          take,
        })
        .then((rows) =>
          rows.map((row) => ({
            type: 'supplier',
            id: row.id,
            title: row.name,
            subtitle: row.code,
          })),
        ),
    );
  }

  const groups = await Promise.all(searches);
  return {
    query: query.q,
    types: permitted,
    results: groups.flat(),
  };
}
