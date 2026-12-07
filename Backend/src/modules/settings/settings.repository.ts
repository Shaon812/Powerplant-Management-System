import type { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../../lib/prisma.ts';

export function listSettings(where: Prisma.SystemSettingWhereInput) {
  return prisma.systemSetting.findMany({ where, orderBy: { key: 'asc' } });
}

export function findSetting(key: string) {
  return prisma.systemSetting.findUnique({ where: { key } });
}
