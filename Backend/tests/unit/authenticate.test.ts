import { describe, expect, it, vi } from 'vitest';
import type { NextFunction, Request, Response } from 'express';
import { authenticate } from '../../src/middleware/authenticate.ts';
import { UnauthorizedError } from '../../src/lib/errors.ts';

function requestWith(overrides: Partial<Request>): Request {
  return {
    cookies: {},
    get: () => undefined,
    ...overrides,
  } as unknown as Request;
}

describe('authenticate middleware', () => {
  it('short-circuits when the request is already authenticated', async () => {
    const auth = { user: { id: 'user-1' }, sessionId: 'session-1' } as never;
    const req = requestWith({ auth, cookies: { pp360_at: 'access-token' } });
    const next = vi.fn() as unknown as NextFunction;

    await (authenticate as unknown as (r: Request, s: Response, n: NextFunction) => Promise<void>)(
      req,
      {} as Response,
      next,
    );

    expect(next).toHaveBeenCalledTimes(1);
    // The same auth context is preserved; no database lookup is repeated.
    expect((req as { auth?: unknown }).auth).toBe(auth);
  });

  it('rejects requests without a bearer token or access cookie', async () => {
    const req = requestWith({});
    const next = vi.fn() as unknown as NextFunction;

    await expect(
      (authenticate as unknown as (r: Request, s: Response, n: NextFunction) => Promise<void>)(
        req,
        {} as Response,
        next,
      ),
    ).rejects.toBeInstanceOf(UnauthorizedError);

    expect(next).not.toHaveBeenCalled();
  });
});
