import { randomUUID } from 'node:crypto';
import type { Request } from 'express';
import { env } from '../../config/env.ts';
import { recordAudit } from '../../lib/audit.ts';
import { toAuthUser, type UserWithAccess } from '../../lib/auth-user.ts';
import { hashToken, createOpaqueToken, createRefreshToken } from '../../lib/tokens.ts';
import { signAccessToken } from '../../lib/jwt.ts';
import { hashPassword, verifyPassword } from '../../lib/password.ts';
import { verifyFirebaseIdToken } from '../../lib/firebase.ts';
import { AppError, ForbiddenError, UnauthorizedError } from '../../lib/errors.ts';
import { prisma } from '../../lib/prisma.ts';
import * as repository from './auth.repository.ts';
import type { ChangePasswordInput, LoginInput } from './auth.validation.ts';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  csrfToken: string;
  refreshExpiresAt: Date;
}

export interface AuthResult extends AuthTokens {
  user: ReturnType<typeof toAuthUser>;
}

function publicUser(user: UserWithAccess) {
  return toAuthUser(user);
}

function requestMeta(req: Request) {
  return {
    ip: req.ip ?? null,
    userAgent: req.get('user-agent') ?? null,
    requestId: req.requestId ?? null,
  };
}

async function createSessionForUser(user: UserWithAccess, req: Request): Promise<AuthResult> {
  const { token, hash } = createRefreshToken();
  const familyId = randomUUID();
  const refreshExpiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
  const meta = requestMeta(req);

  const session = await repository.createSession({
    userId: user.id,
    tokenHash: hash,
    familyId,
    expiresAt: refreshExpiresAt,
    ip: meta.ip,
    userAgent: meta.userAgent,
  });

  const accessToken = await signAccessToken(user.id, session.id, user.tokenVersion);
  const csrfToken = createOpaqueToken(24);

  await repository.updateUserLoginState(user.id, { lastLoginAt: new Date() });

  return {
    user: publicUser(user),
    accessToken,
    refreshToken: token,
    csrfToken,
    refreshExpiresAt,
  };
}

function ensureActive(user: UserWithAccess): void {
  if (user.status !== 'ACTIVE') {
    throw new ForbiddenError('This account is not active');
  }
}

export async function login(input: LoginInput, req: Request): Promise<AuthResult> {
  const meta = requestMeta(req);
  const user = await repository.findUserByEmail(input.email);

  if (!user || !user.passwordHash) {
    await repository.recordLoginAttempt({
      email: input.email,
      ip: meta.ip,
      userAgent: meta.userAgent,
      success: false,
    });
    await recordAudit({
      actorEmail: input.email,
      action: 'auth.login_failed',
      entityType: 'User',
      entityId: null,
      ip: meta.ip,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
      after: { reason: 'unknown_account_or_no_password' },
    });
    throw new UnauthorizedError('Invalid email or password');
  }

  const passwordValid = await verifyPassword(user.passwordHash, input.password);
  if (!passwordValid) {
    await repository.recordLoginAttempt({
      email: input.email,
      ip: meta.ip,
      userAgent: meta.userAgent,
      success: false,
    });
    await recordAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'auth.login_failed',
      entityType: 'User',
      entityId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
      after: { reason: 'invalid_password' },
    });
    throw new UnauthorizedError('Invalid email or password');
  }

  ensureActive(user);

  const result = await createSessionForUser(user, req);
  await repository.recordLoginAttempt({
    email: input.email,
    ip: meta.ip,
    userAgent: meta.userAgent,
    success: true,
  });
  await recordAudit({
    actorId: user.id,
    actorEmail: user.email,
    action: 'auth.login',
    entityType: 'User',
    entityId: user.id,
    ip: meta.ip,
    userAgent: meta.userAgent,
    requestId: meta.requestId,
  });

  return result;
}

export async function firebaseLogin(idToken: string, req: Request): Promise<AuthResult> {
  const identity = await verifyFirebaseIdToken(idToken);
  const meta = requestMeta(req);

  let user: UserWithAccess;
  const linkedIdentity = await repository.findIdentity('FIREBASE', identity.uid);

  if (linkedIdentity) {
    user = linkedIdentity.user;
    await repository.updateIdentityLastUsed(linkedIdentity.id);
  } else {
    const matchingUser = await repository.findUserByEmail(identity.email);
    if (!matchingUser) {
      await recordAudit({
        actorEmail: identity.email,
        action: 'auth.firebase_login_denied',
        entityType: 'User',
        entityId: null,
        ip: meta.ip,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        after: { reason: 'account_not_provisioned', provider: 'FIREBASE' },
      });
      throw new ForbiddenError(
        'No PowerPlant360 account is provisioned for this email. Contact an administrator.',
        { code: 'ACCOUNT_NOT_PROVISIONED' },
      );
    }

    user = matchingUser;
    await repository.createIdentity({
      userId: matchingUser.id,
      provider: 'FIREBASE',
      providerUserId: identity.uid,
      email: identity.email,
    });
    await repository.updateUserLoginState(matchingUser.id, {
      lastLoginAt: new Date(),
      emailVerified: true,
      ...(matchingUser.avatarUrl ? {} : { avatarUrl: identity.photoUrl ?? null }),
    });
  }

  ensureActive(user);

  const result = await createSessionForUser(user, req);
  await recordAudit({
    actorId: user.id,
    actorEmail: user.email,
    action: 'auth.firebase_login',
    entityType: 'User',
    entityId: user.id,
    ip: meta.ip,
    userAgent: meta.userAgent,
    requestId: meta.requestId,
    after: { provider: 'FIREBASE' },
  });

  return result;
}

export async function refresh(refreshToken: string, req: Request): Promise<AuthResult> {
  if (!refreshToken) throw new UnauthorizedError('Refresh token is required');

  const tokenHash = hashToken(refreshToken);
  const session = await repository.findSessionByHash(tokenHash);
  const meta = requestMeta(req);

  if (!session) {
    throw new UnauthorizedError('Invalid refresh token');
  }

  if (session.revokedAt || session.replacedByHash) {
    await repository.revokeFamily(session.familyId);
    await recordAudit({
      actorId: session.userId,
      actorEmail: session.user.email,
      action: 'auth.refresh_token_reuse',
      entityType: 'RefreshSession',
      entityId: session.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
      after: { familyId: session.familyId },
    });
    throw new UnauthorizedError('Refresh token has already been used');
  }

  if (session.expiresAt <= new Date()) {
    throw new UnauthorizedError('Refresh token has expired');
  }

  const familyStart = await repository.findFamilyStart(session.familyId);
  const absoluteDeadline = new Date(
    (familyStart?.createdAt ?? session.createdAt).getTime() +
      env.REFRESH_TOKEN_ABSOLUTE_DAYS * 24 * 60 * 60 * 1000,
  );

  if (absoluteDeadline <= new Date()) {
    await repository.revokeFamily(session.familyId);
    await recordAudit({
      actorId: session.userId,
      actorEmail: session.user.email,
      action: 'auth.session_absolute_expiry',
      entityType: 'RefreshSession',
      entityId: session.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
      after: { familyId: session.familyId },
    });
    throw new UnauthorizedError('Session has reached its maximum lifetime; please sign in again');
  }

  const user = session.user;
  ensureActive(user);

  const { token, hash } = createRefreshToken();
  const refreshExpiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

  const newSession = await prisma.$transaction(async (tx) => {
    await tx.refreshSession.update({
      where: { id: session.id },
      data: {
        revokedAt: new Date(),
        replacedByHash: hash,
        lastUsedAt: new Date(),
      },
    });

    return tx.refreshSession.create({
      data: {
        userId: user.id,
        tokenHash: hash,
        familyId: session.familyId,
        expiresAt: refreshExpiresAt,
        ip: meta.ip,
        userAgent: meta.userAgent,
      },
    });
  });

  const accessToken = await signAccessToken(user.id, newSession.id, user.tokenVersion);
  const csrfToken = createOpaqueToken(24);

  await recordAudit({
    actorId: user.id,
    actorEmail: user.email,
    action: 'auth.token_refreshed',
    entityType: 'RefreshSession',
    entityId: newSession.id,
    ip: meta.ip,
    userAgent: meta.userAgent,
    requestId: meta.requestId,
  });

  return {
    user: publicUser(user),
    accessToken,
    refreshToken: token,
    csrfToken,
    refreshExpiresAt,
  };
}

export async function logout(
  refreshToken: string | undefined,
  sessionId: string | undefined,
  req: Request,
): Promise<void> {
  if (refreshToken) {
    await repository.revokeSessionByHash(hashToken(refreshToken));
  }
  if (sessionId) {
    await repository.revokeSessionById(sessionId);
  }

  if (req.auth) {
    await recordAudit({
      actorId: req.auth.user.id,
      actorEmail: req.auth.user.email,
      action: 'auth.logout',
      entityType: 'User',
      entityId: req.auth.user.id,
      ...requestMeta(req),
    });
  }
}

export async function logoutAll(userId: string, req: Request): Promise<void> {
  await repository.revokeAllUserSessions(userId);
  await prisma.user.update({
    where: { id: userId },
    data: { tokenVersion: { increment: 1 } },
  });

  await recordAudit({
    actorId: userId,
    action: 'auth.logout_all',
    entityType: 'User',
    entityId: userId,
    ...requestMeta(req),
  });
}

export async function changePassword(
  userId: string,
  input: ChangePasswordInput,
  req: Request,
): Promise<void> {
  const user = await repository.findUserById(userId);
  if (!user || !user.passwordHash) {
    throw new UnauthorizedError('Account does not have a local password');
  }

  const valid = await verifyPassword(user.passwordHash, input.currentPassword);
  if (!valid) {
    throw new UnauthorizedError('Current password is incorrect');
  }

  const passwordHash = await hashPassword(input.newPassword);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { passwordHash, mustChangePassword: false, tokenVersion: { increment: 1 } },
    }),
    prisma.refreshSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  await recordAudit({
    actorId: userId,
    actorEmail: user.email,
    action: 'auth.password_changed',
    entityType: 'User',
    entityId: userId,
    ...requestMeta(req),
  });
}

export async function listSessions(userId: string) {
  return repository.listActiveSessions(userId);
}

export async function revokeSession(
  userId: string,
  sessionId: string,
  req: Request,
): Promise<void> {
  const session = await repository.findSessionById(sessionId);
  if (!session || session.userId !== userId) {
    throw new AppError(404, 'NOT_FOUND', 'Session not found');
  }

  await repository.revokeSessionById(sessionId);
  await recordAudit({
    actorId: userId,
    action: 'auth.session_revoked',
    entityType: 'RefreshSession',
    entityId: sessionId,
    ...requestMeta(req),
  });
}

export function me(user: UserWithAccess) {
  return publicUser(user);
}
