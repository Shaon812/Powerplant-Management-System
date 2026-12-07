import type { RequestHandler } from 'express';
import { COOKIES } from '../config/constants.ts';
import { prisma } from '../lib/prisma.ts';
import { userAccessInclude, toAuthUser } from '../lib/auth-user.ts';
import { UnauthorizedError } from '../lib/errors.ts';
import { verifyAccessToken } from '../lib/jwt.ts';

export const authenticate: RequestHandler = async (req, _res, next) => {
  // Several routers are mounted at /api/v1, so Express runs this middleware
  // once per router until a route matches. Authenticate only the first time.
  if (req.auth) {
    next();
    return;
  }

  const header = req.get('authorization');
  const bearerToken = header?.startsWith('Bearer ') ? header.slice(7).trim() : undefined;
  const token = bearerToken || req.cookies?.[COOKIES.access];

  if (!token) {
    throw new UnauthorizedError('Authentication required');
  }

  const claims = await verifyAccessToken(token);

  const session = await prisma.refreshSession.findUnique({
    where: { id: claims.sid },
    select: {
      id: true,
      userId: true,
      revokedAt: true,
      expiresAt: true,
    },
  });

  if (
    !session ||
    session.userId !== claims.sub ||
    session.revokedAt !== null ||
    session.expiresAt <= new Date()
  ) {
    throw new UnauthorizedError('Session is no longer valid');
  }

  const user = await prisma.user.findFirst({
    where: { id: claims.sub, deletedAt: null },
    include: userAccessInclude,
  });

  if (!user || user.status !== 'ACTIVE' || user.tokenVersion !== claims.ver) {
    throw new UnauthorizedError('Account is not active');
  }

  req.auth = {
    user: toAuthUser(user),
    sessionId: session.id,
    source: bearerToken ? 'bearer' : 'cookie',
  };

  next();
};
