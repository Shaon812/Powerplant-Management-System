import type { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../../lib/prisma.ts';

export const categoryInclude = {
  children: { select: { id: true, code: true, name: true } },
  _count: { select: { documents: true } },
} satisfies Prisma.DocumentCategoryInclude;

export const documentInclude = {
  category: { select: { id: true, code: true, name: true } },
  versions: { orderBy: { version: 'desc' } },
  links: true,
} satisfies Prisma.DocumentInclude;

export function listCategories(where: Prisma.DocumentCategoryWhereInput) {
  return prisma.documentCategory.findMany({ where, include: categoryInclude, orderBy: { name: 'asc' } });
}

export function findCategory(id: string) {
  return prisma.documentCategory.findUnique({ where: { id }, include: categoryInclude });
}

export function listDocuments(
  where: Prisma.DocumentWhereInput,
  skip: number,
  take: number,
  orderBy: Prisma.DocumentOrderByWithRelationInput,
) {
  return prisma.document.findMany({ where, include: documentInclude, orderBy, skip, take });
}

export function countDocuments(where: Prisma.DocumentWhereInput) {
  return prisma.document.count({ where });
}

export function findDocument(id: string) {
  return prisma.document.findFirst({ where: { id, deletedAt: null }, include: documentInclude });
}
