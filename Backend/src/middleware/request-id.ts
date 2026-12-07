import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';

export const requestId: RequestHandler = (req, res, next) => {
  const id = req.get('x-request-id') ?? randomUUID();
  req.requestId = id;
  req.validated = {};
  res.setHeader('x-request-id', id);
  next();
};
