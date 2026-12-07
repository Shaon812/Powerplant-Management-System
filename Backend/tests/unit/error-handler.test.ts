import { describe, expect, it, vi } from 'vitest';
import type { NextFunction, Request, Response } from 'express';
import { errorHandler } from '../../src/middleware/error-handler.ts';
import { NotFoundError } from '../../src/lib/errors.ts';

interface Captured {
  status?: number;
  type?: string;
  body?: { code?: string; detail?: string; status?: number };
}

function invoke(error: unknown): Captured {
  const captured: Captured = {};
  const res = {
    headersSent: false,
    status(code: number) {
      captured.status = code;
      return this;
    },
    type(value: string) {
      captured.type = value;
      return this;
    },
    json(body: Captured['body']) {
      captured.body = body;
      return this;
    },
  } as unknown as Response;

  const req = {
    requestId: 'test-request',
    method: 'GET',
    originalUrl: '/test',
  } as unknown as Request;

  errorHandler(error, req, res, vi.fn() as unknown as NextFunction);
  return captured;
}

describe('error handler', () => {
  it('maps application errors to their status and code', () => {
    const result = invoke(new NotFoundError('Document'));
    expect(result.status).toBe(404);
    expect(result.body?.code).toBe('NOT_FOUND');
  });

  it('maps oversized request bodies to 413', () => {
    const error = Object.assign(new Error('too large'), { type: 'entity.too.large' });
    const result = invoke(error);
    expect(result.status).toBe(413);
    expect(result.body?.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('maps malformed bodies to 400', () => {
    const error = Object.assign(new SyntaxError('bad json'), { type: 'entity.parse.failed' });
    const result = invoke(error);
    expect(result.status).toBe(400);
    expect(result.body?.code).toBe('INVALID_PAYLOAD');
  });

  it('hides unexpected error details', () => {
    const result = invoke(new Error('database password leaked'));
    expect(result.status).toBe(500);
    expect(result.body?.detail).toBe('An unexpected error occurred');
  });
});
