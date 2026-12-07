import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { logger } from '../lib/logger.ts';
import { isAppError } from '../lib/errors.ts';

interface PrismaLikeError {
  code?: string;
  name?: string;
}

function isPrismaKnownError(error: unknown): error is PrismaLikeError & { code: string } {
  if (typeof error !== 'object' || error === null) return false;
  const candidate = error as PrismaLikeError;
  return (
    typeof candidate.code === 'string' &&
    typeof candidate.name === 'string' &&
    candidate.name.includes('Prisma')
  );
}

/**
 * Body-parser failures (oversized or malformed bodies) are not AppErrors, so
 * map the well-known `type` values explicitly instead of returning a 500.
 */
const BODY_PARSER_ERRORS: Record<string, { status: number; code: string; message: string }> = {
  'entity.too.large': {
    status: 413,
    code: 'PAYLOAD_TOO_LARGE',
    message: 'Request payload is too large',
  },
  'entity.parse.failed': {
    status: 400,
    code: 'INVALID_PAYLOAD',
    message: 'Request body could not be parsed',
  },
  'encoding.unsupported': {
    status: 415,
    code: 'UNSUPPORTED_ENCODING',
    message: 'Request encoding is not supported',
  },
};

function bodyParserError(error: unknown) {
  if (typeof error !== 'object' || error === null) return undefined;
  const type = (error as { type?: unknown }).type;
  return typeof type === 'string' ? BODY_PARSER_ERRORS[type] : undefined;
}

const PRISMA_STATUS: Record<string, { status: number; code: string; message: string }> = {
  P2002: {
    status: 409,
    code: 'UNIQUE_CONSTRAINT',
    message: 'A record with these values already exists',
  },
  P2003: {
    status: 409,
    code: 'FOREIGN_KEY_CONSTRAINT',
    message: 'Related record does not exist or is in use',
  },
  P2025: { status: 404, code: 'NOT_FOUND', message: 'Resource not found' },
};

export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  let status = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'An unexpected error occurred';
  let details: unknown;
  const parserError = bodyParserError(error);

  if (isAppError(error)) {
    status = error.statusCode;
    code = error.code;
    message = error.message;
    details = error.details;
  } else if (error instanceof ZodError) {
    status = 422;
    code = 'VALIDATION_ERROR';
    message = 'Validation failed';
    details = error.flatten();
  } else if (parserError) {
    status = parserError.status;
    code = parserError.code;
    message = parserError.message;
  } else if (isPrismaKnownError(error)) {
    const mapped = PRISMA_STATUS[error.code];
    if (mapped) {
      status = mapped.status;
      code = mapped.code;
      message = mapped.message;
    }
  }

  if (status >= 500) {
    logger.error(
      {
        err: error,
        requestId: req.requestId,
        method: req.method,
        path: req.originalUrl,
      },
      'Unhandled request error',
    );
  } else {
    logger.warn(
      {
        code,
        status,
        requestId: req.requestId,
        method: req.method,
        path: req.originalUrl,
      },
      'Request rejected',
    );
  }

  res
    .status(status)
    .type('application/problem+json')
    .json({
      type: `https://powerplant360.local/errors/${code.toLowerCase()}`,
      title: status >= 500 ? 'Internal Server Error' : message,
      status,
      detail: message,
      code,
      ...(details !== undefined ? { errors: details } : {}),
      requestId: req.requestId,
    });
};
