import type { Prisma } from '../../generated/prisma/client.ts';
import { recordAudit } from '../../lib/audit.ts';
import type { ServiceContext } from '../../lib/context.ts';
import { NotFoundError } from '../../lib/errors.ts';
import { prisma } from '../../lib/prisma.ts';
import { auditMeta } from '../../lib/serialize.ts';
import type { AuthUser } from '../../types/auth.ts';
import * as repository from './settings.repository.ts';

export async function listSettings(_actor: AuthUser, query: { search?: string }) {
  return repository.listSettings(
    query.search
      ? {
          OR: [
            { key: { contains: query.search, mode: 'insensitive' } },
            { description: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {},
  );
}

export async function getSetting(_actor: AuthUser, key: string) {
  const setting = await repository.findSetting(key);
  if (!setting) throw new NotFoundError('Setting');
  return setting;
}

export async function setSetting(
  key: string,
  input: { value: unknown; description?: string },
  context: ServiceContext,
) {
  const existing = await repository.findSetting(key);
  const value = input.value as Prisma.InputJsonValue;

  const setting = await prisma.systemSetting.upsert({
    where: { key },
    create: {
      key,
      value,
      description: input.description ?? null,
      updatedById: context.actor.id,
    },
    update: {
      value,
      ...(input.description !== undefined ? { description: input.description } : {}),
      updatedById: context.actor.id,
    },
  });

  await recordAudit({
    ...auditMeta(context),
    action: existing ? 'setting.updated' : 'setting.created',
    entityType: 'SystemSetting',
    entityId: key,
    before: existing ?? undefined,
    after: setting,
  });

  return setting;
}

export async function deleteSetting(key: string, context: ServiceContext): Promise<void> {
  const existing = await repository.findSetting(key);
  if (!existing) throw new NotFoundError('Setting');

  await prisma.systemSetting.delete({ where: { key } });

  await recordAudit({
    ...auditMeta(context),
    action: 'setting.deleted',
    entityType: 'SystemSetting',
    entityId: key,
    before: existing,
  });
}
