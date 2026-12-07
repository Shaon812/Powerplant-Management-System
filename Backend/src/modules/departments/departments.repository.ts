import type { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../../lib/prisma.ts';

export const departmentInclude = {
  plant: { select: { id: true, code: true, name: true } },
  _count: { select: { users: true, employees: true } },
} satisfies Prisma.DepartmentInclude;

export type DepartmentDetail = Prisma.DepartmentGetPayload<{
  include: typeof departmentInclude;
}>;

export function listDepartments(where: Prisma.DepartmentWhereInput) {
  return prisma.department.findMany({
    where,
    include: departmentInclude,
    orderBy: { name: 'asc' },
  });
}

export function findDepartment(id: string) {
  return prisma.department.findUnique({
    where: { id },
    include: departmentInclude,
  });
}

export function createDepartment(data: Prisma.DepartmentCreateInput) {
  return prisma.department.create({ data, include: departmentInclude });
}

export function updateDepartment(id: string, data: Prisma.DepartmentUpdateInput) {
  return prisma.department.update({ where: { id }, data, include: departmentInclude });
}

export function deleteDepartment(id: string) {
  return prisma.department.delete({ where: { id } });
}
