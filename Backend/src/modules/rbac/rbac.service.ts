import type { ServiceContext } from '../../lib/context.ts';
import { recordAudit } from '../../lib/audit.ts';
import { BadRequestError, ConflictError, NotFoundError } from '../../lib/errors.ts';
import * as repository from './rbac.repository.ts';
import type { UpdateRolePermissionsInput } from './rbac.validation.ts';

type RoleWithPermissions = Awaited<ReturnType<typeof repository.listRoles>>[number];

function serializeRole(role: RoleWithPermissions) {
  return {
    id: role.id,
    code: role.code,
    name: role.name,
    description: role.description,
    isSystem: role.isSystem,
    userCount: role._count.users,
    permissions: role.permissions
      .map((item) => item.permission)
      .sort((a, b) => a.key.localeCompare(b.key)),
  };
}

function auditMeta(context: ServiceContext) {
  return {
    actorId: context.actor.id,
    actorEmail: context.actor.email,
    ip: context.ip,
    userAgent: context.userAgent,
    requestId: context.requestId,
  };
}

export async function listRoles() {
  const roles = await repository.listRoles();
  return roles.map(serializeRole);
}

export async function listPermissions() {
  return repository.listPermissions();
}

export async function updateRolePermissions(
  roleId: string,
  input: UpdateRolePermissionsInput,
  context: ServiceContext,
) {
  const role = await repository.findRole(roleId);
  if (!role) throw new NotFoundError('Role');

  if (role.code === 'SUPER_ADMIN') {
    throw new ConflictError('SUPER_ADMIN always retains every permission and cannot be edited');
  }

  const uniqueKeys = [...new Set(input.permissionKeys)];
  const permissions = await repository.findPermissionsByKeys(uniqueKeys);

  if (permissions.length !== uniqueKeys.length) {
    const found = new Set(permissions.map((permission) => permission.key));
    throw new BadRequestError('One or more permissions do not exist', {
      missingPermissions: uniqueKeys.filter((key) => !found.has(key)),
    });
  }

  const before = role.permissions.map((item) => item.permission.key).sort();
  await repository.replaceRolePermissions(
    roleId,
    permissions.map((permission) => permission.id),
  );

  const after = [...uniqueKeys].sort();

  await recordAudit({
    ...auditMeta(context),
    action: 'role.permissions_updated',
    entityType: 'Role',
    entityId: roleId,
    before: { permissions: before },
    after: { permissions: after },
  });

  return { id: roleId, code: role.code, permissions: after };
}
