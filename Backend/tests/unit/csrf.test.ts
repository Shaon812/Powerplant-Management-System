import { describe, expect, it, vi } from 'vitest';
import type { NextFunction, Request, Response } from 'express';
import { ForbiddenError } from '../../src/lib/errors.ts';
import { csrfProtection } from '../../src/middleware/csrf.ts';

const handler = csrfProtection as unknown as (
  req: Request,
  res: Response,
  next: NextFunction,
) => void;

function request(overrides: Partial<Record<string, unknown>>): Request {
  return {
    method: 'POST',
    cookies: {},
    get: () => undefined,
    ...overrides,
  } as unknown as Request;
}

const res = {} as Response;

describe('csrf protection', () => {
  it('skips safe methods', () => {
    const next = vi.fn() as unknown as NextFunction;
    handler(request({ method: 'GET', auth: { source: 'cookie' } }), res, next);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('skips bearer-authenticated requests', () => {
    const next = vi.fn() as unknown as NextFunction;
    handler(request({ auth: { source: 'bearer' } }), res, next);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('rejects cookie-authenticated requests without tokens', () => {
    const next = vi.fn() as unknown as NextFunction;
    expect(() => handler(request({ auth: { source: 'cookie' } }), res, next)).toThrow(
      ForbiddenError,
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('accepts matching cookie and header tokens', () => {
    const next = vi.fn() as unknown as NextFunction;
    handler(
      request({
        auth: { source: 'cookie' },
        cookies: { pp360_csrf: 'token-value' },
        get: (name: string) => (name.toLowerCase() === 'x-csrf-token' ? 'token-value' : undefined),
      }),
      res,
      next,
    );
    expect(next).toHaveBeenCalledTimes(1);
  });
});
