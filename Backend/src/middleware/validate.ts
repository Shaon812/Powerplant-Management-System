import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { UnprocessableEntityError } from '../lib/errors.ts';

type Source = 'body' | 'query' | 'params';

export function validate(schema: ZodType, source: Source = 'body'): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      throw new UnprocessableEntityError('Validation failed', result.error.flatten());
    }

    req.validated[source] = result.data;
    if (source === 'body') {
      req.body = result.data;
    }

    next();
  };
}
