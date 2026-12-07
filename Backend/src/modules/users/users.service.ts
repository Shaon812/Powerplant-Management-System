import type { AuthUser } from '../../types/auth.ts';
import { recordAudit } from '../../lib/audit.ts';
import { hashPassword } from '../../lib/password.ts';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../../lib/errors.ts';
import { buildPaginationMeta, getPagination } from '../../lib/pagination.ts';
import { prisma } from '../../lib/prisma.ts';
import type { ServiceContext } from '../../lib/context.ts';
import * as repository from './users.repository.ts';
import type {
  CreateUserInput,
  ListUsersQuery,
  SetPlantsInput,
  SetRolesInput,
  UpdateUserInput,
} from './users.validation.ts';

const SUPER_ADMIN = 'SUPER_ADMIN';

function serializeUser(user: repository.UserDetail) {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    employeeNo: user.employeeNo,
    departmentId: user.departmentId,
    department: user.department,
    status: user.status,
    emailVerified: user.emailVerified,
    avatarUrl: user.avatarUrl,
    lastLoginAt: user.lastLoginAt,
    mustChangePassword: user.mustChangePassword,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    roles: user.roles.map((item) => item.role),
    plants: user.plantAccess.map((item) => item.plant),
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

async function getOrThrow(id: string) {
  const user = await repository.findUserDetail(id);
  if (!user) throw new NotFoundError('User');
  return user;
}

function ensureCanManageTarget(actor: AuthUser, targetRoles: string[]): void {
  if (!actor.isSuperAdmin && targetRoles.includes(SUPER_ADMIN)) {
    throw new ForbiddenError('Only a Super Administrator can manage a Super Administrator');
  }
}

export async function list(query: ListUsersQuery) {
  const { skip, take, page, limit } = getPagination(query);

  const where = {
    deletedAt: null,
    ...(query.status ? { status: query.status } : {}),
    ...(query.departmentId ? { departmentId: query.departmentId } : {}),
    ...(query.role ? { roles: { some: { role: { code: query.role } } } } : {}),
    ...(query.plantId ? { plantAccess: { some: { plantId: query.plantId } } } : {}),
    ...(query.search
      ? {
          OR: [
            { email: { contains: query.search, mode: 'insensitive' as const } },
            { firstName: { contains: query.search, mode: 'insensitive' as const } },
            { lastName: { contains: query.search, mode: 'insensitive' as const } },
            { employeeNo: { contains: query.search, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    repository.findUsers(where, skip, take),
    repository.countUsers(where),
  ]);

  return {
    items: items.map(serializeUser),
    meta: buildPaginationMeta(total, page, limit),
  };
}

export async function create(input: CreateUserInput, context: ServiceContext) {
  if (input.roleCodes.includes(SUPER_ADMIN) && !context.actor.isSuperAdmin) {
    throw new ForbiddenError('Only a Super Administrator can assign the Super Administrator role');
  }

  const roles = await repository.findRolesByCodes(input.roleCodes);
  if (roles.length !== input.roleCodes.length) {
    const found = new Set(roles.map((role) => role.code));
    throw new BadRequestError('One or more roles do not exist', {
      missingRoles: input.roleCodes.filter((code) => !found.has(code)),
    });
  }

  if (input.plantIds.length > 0) {
    const plantCount = await repository.countExistingPlants(input.plantIds);
    if (plantCount !== input.plantIds.length) {
      throw new BadRequestError('One or more plants do not exist');
    }
  }

  const passwordHash = await hashPassword(input.password);

  try {
    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone ?? null,
        employeeNo: input.employeeNo ?? null,
        departmentId: input.departmentId ?? null,
        status: input.status,
        mustChangePassword: input.mustChangePassword,
        roles: {
          create: roles.map((role) => ({ roleId: role.id })),
        },
        plantAccess: {
          create: input.plantIds.map((plantId) => ({ plantId })),
        },
      },
      include: repository.userDetailInclude,
    });

    await recordAudit(
      {
        ...auditMeta(context),
        action: 'user.created',
        entityType: 'User',
        entityId: user.id,
        after: serializeUser(user),
      },
      prisma,
    );

    return serializeUser(user);
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: string }).code === 'P2002'
    ) {
      throw new ConflictError('A user with this email or employee number already exists');
    }
    throw error;
  }
}

export async function getById(id: string) {
  const user = await getOrThrow(id);
  return serializeUser(user);
}

export async function update(id: string, input: UpdateUserInput, context: ServiceContext) {
  const before = await getOrThrow(id);
  ensureCanManageTarget(
    context.actor,
    before.roles.map((item) => item.role.code),
  );

  if (input.status && input.status !== 'ACTIVE') {
    await prisma.$transaction([
      prisma.user.update({
        where: { id },
        data: {
          ...input,
          tokenVersion: { increment: 1 },
        },
      }),
      prisma.refreshSession.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
  } else {
    await prisma.user.update({ where: { id }, data: input });
  }

  const after = await getOrThrow(id);

  await recordAudit(
    {
      ...auditMeta(context),
      action: 'user.updated',
      entityType: 'User',
      entityId: id,
      before: serializeUser(before),
      after: serializeUser(after),
    },
    prisma,
  );

  return serializeUser(after);
}

export async function remove(id: string, context: ServiceContext) {
  if (context.actor.id === id) {
    throw new BadRequestError('You cannot deactivate your own account');
  }

  const before = await getOrThrow(id);
  ensureCanManageTarget(
    context.actor,
    before.roles.map((item) => item.role.code),
  );

  await prisma.$transaction([
    prisma.user.update({
      where: { id },
      data: {
        status: 'INACTIVE',
        deletedAt: new Date(),
        tokenVersion: { increment: 1 },
      },
    }),
    prisma.refreshSession.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  await recordAudit(
    {
      ...auditMeta(context),
      action: 'user.deactivated',
      entityType: 'User',
      entityId: id,
      before: serializeUser(before),
    },
    prisma,
  );
}

export async function setRoles(id: string, input: SetRolesInput, context: ServiceContext) {
  const before = await getOrThrow(id);
  ensureCanManageTarget(
    context.actor,
    before.roles.map((item) => item.role.code),
  );

  if (input.roleCodes.includes(SUPER_ADMIN) && !context.actor.isSuperAdmin) {
    throw new ForbiddenError('Only a Super Administrator can assign the Super Administrator role');
  }

  const roles = await repository.findRolesByCodes(input.roleCodes);
  if (roles.length !== input.roleCodes.length) {
    const found = new Set(roles.map((role) => role.code));
    throw new BadRequestError('One or more roles do not exist', {
      missingRoles: input.roleCodes.filter((code) => !found.has(code)),
    });
  }

  await prisma.$transaction([
    prisma.userRole.deleteMany({ where: { userId: id } }),
    prisma.userRole.createMany({
      data: roles.map((role) => ({ userId: id, roleId: role.id })),
    }),
  ]);

  const after = await getOrThrow(id);

  await recordAudit(
    {
      ...auditMeta(context),
      action: 'user.roles_updated',
      entityType: 'User',
      entityId: id,
      before: { roles: before.roles.map((item) => item.role.code) },
      after: { roles: after.roles.map((item) => item.role.code) },
    },
    prisma,
  );

  return serializeUser(after);
}

export async function setPlants(id: string, input: SetPlantsInput, context: ServiceContext) {
  const before = await getOrThrow(id);

  if (input.plantIds.length > 0) {
    const plantCount = await repository.countExistingPlants(input.plantIds);
    if (plantCount !== input.plantIds.length) {
      throw new BadRequestError('One or more plants do not exist');
    }
  }

  await prisma.$transaction([
    prisma.userPlantAccess.deleteMany({ where: { userId: id } }),
    prisma.userPlantAccess.createMany({
      data: input.plantIds.map((plantId) => ({ userId: id, plantId })),
    }),
  ]);

  const after = await getOrThrow(id);

  await recordAudit(
    {
      ...auditMeta(context),
      action: 'user.plant_access_updated',
      entityType: 'User',
      entityId: id,
      before: { plantIds: before.plantAccess.map((item) => item.plantId) },
      after: { plantIds: after.plantAccess.map((item) => item.plantId) },
    },
    prisma,
  );

  return serializeUser(after);
}
