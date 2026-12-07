import { prisma } from '../../lib/prisma.ts';
import { userAccessInclude } from '../../lib/auth-user.ts';

export function findUserByEmail(email: string) {
  return prisma.user.findFirst({
    where: { email: email.toLowerCase(), deletedAt: null },
    include: userAccessInclude,
  });
}

export function findUserById(id: string) {
  return prisma.user.findFirst({
    where: { id, deletedAt: null },
    include: userAccessInclude,
  });
}

export function findIdentity(provider: 'LOCAL' | 'GOOGLE' | 'FIREBASE', providerUserId: string) {
  return prisma.userIdentity.findUnique({
    where: { provider_providerUserId: { provider, providerUserId } },
    include: {
      user: { include: userAccessInclude },
    },
  });
}

export function createIdentity(input: {
  userId: string;
  provider: 'LOCAL' | 'GOOGLE' | 'FIREBASE';
  providerUserId: string;
  email: string;
}) {
  return prisma.userIdentity.create({ data: input });
}

export function updateIdentityLastUsed(id: string) {
  return prisma.userIdentity.update({ where: { id }, data: { lastUsedAt: new Date() } });
}

export function createSession(input: {
  userId: string;
  tokenHash: string;
  familyId: string;
  expiresAt: Date;
  ip?: string | null;
  userAgent?: string | null;
}) {
  return prisma.refreshSession.create({ data: input });
}

export function findSessionByHash(tokenHash: string) {
  return prisma.refreshSession.findUnique({
    where: { tokenHash },
    include: {
      user: { include: userAccessInclude },
    },
  });
}

export function findSessionById(id: string) {
  return prisma.refreshSession.findUnique({ where: { id } });
}

export function findFamilyStart(familyId: string) {
  return prisma.refreshSession.findFirst({
    where: { familyId },
    orderBy: { createdAt: 'asc' },
    select: { createdAt: true },
  });
}

export function revokeSessionById(id: string) {
  return prisma.refreshSession.update({
    where: { id },
    data: { revokedAt: new Date() },
  });
}

export function revokeSessionByHash(tokenHash: string) {
  return prisma.refreshSession.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export function revokeFamily(familyId: string) {
  return prisma.refreshSession.updateMany({
    where: { familyId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export function revokeAllUserSessions(userId: string) {
  return prisma.refreshSession.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export function listActiveSessions(userId: string) {
  return prisma.refreshSession.findMany({
    where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { lastUsedAt: 'desc' },
    select: {
      id: true,
      ip: true,
      userAgent: true,
      createdAt: true,
      lastUsedAt: true,
      expiresAt: true,
    },
  });
}

export function recordLoginAttempt(input: {
  email: string;
  ip?: string | null;
  success: boolean;
  userAgent?: string | null;
}) {
  return prisma.loginAttempt.create({ data: input });
}

export function updateUserLoginState(
  userId: string,
  data: { lastLoginAt: Date; emailVerified?: boolean; avatarUrl?: string | null },
) {
  return prisma.user.update({ where: { id: userId }, data });
}
