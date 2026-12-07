import { Router } from 'express';
import type { Request, Response } from 'express';
import type { Prisma } from '../../generated/prisma/client.ts';
import { authenticate } from '../../middleware/authenticate.ts';
import { authorize } from '../../middleware/authorize.ts';
import { validate } from '../../middleware/validate.ts';
import { buildPaginationMeta, getPagination } from '../../lib/pagination.ts';
import { prisma } from '../../lib/prisma.ts';
import { sendData } from '../../lib/response.ts';
import { listAuditLogsQuerySchema, type ListAuditLogsQuery } from './audit.validation.ts';

export const auditRoutes = Router();

auditRoutes.use(authenticate);

auditRoutes.get(
  '/',
  authorize('audit:read'),
  validate(listAuditLogsQuerySchema, 'query'),
  async (req: Request, res: Response) => {
    const query = req.validated.query as ListAuditLogsQuery;
    const { skip, take, page, limit } = getPagination(query);

    const where: Prisma.AuditLogWhereInput = {
      ...(query.action ? { action: { contains: query.action, mode: 'insensitive' } } : {}),
      ...(query.entityType ? { entityType: query.entityType } : {}),
      ...(query.entityId ? { entityId: query.entityId } : {}),
      ...(query.actorId ? { actorId: query.actorId } : {}),
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: query.from } : {}),
              ...(query.to ? { lte: query.to } : {}),
            },
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      prisma.auditLog.count({ where }),
    ]);

    sendData(res, items, 200, buildPaginationMeta(total, page, limit));
  },
);
