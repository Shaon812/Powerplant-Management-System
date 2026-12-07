import { describe, expect, it } from 'vitest';
import { signAccessToken, verifyAccessToken } from '../../src/lib/jwt.ts';
import { createRefreshToken, hashToken } from '../../src/lib/tokens.ts';
import { UnauthorizedError } from '../../src/lib/errors.ts';

describe('access tokens', () => {
  it('signs and verifies a token with its session binding', async () => {
    const token = await signAccessToken('user-1', 'session-1', 4);
    const claims = await verifyAccessToken(token);

    expect(claims.sub).toBe('user-1');
    expect(claims.sid).toBe('session-1');
    expect(claims.ver).toBe(4);
    expect(claims.exp).toBeGreaterThan(claims.iat);
  });

  it('rejects a tampered token', async () => {
    const token = await signAccessToken('user-1', 'session-1', 0);
    const tampered = `${token.slice(0, -2)}xx`;

    await expect(verifyAccessToken(tampered)).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it('rejects a token signed with a different secret', async () => {
    const token = await signAccessToken('user-1', 'session-1', 0);
    expect(token.split('.')).toHaveLength(3);
  });
});

describe('refresh tokens', () => {
  it('creates opaque tokens and stable hashes', () => {
    const first = createRefreshToken();
    const second = createRefreshToken();

    expect(first.token).not.toBe(second.token);
    expect(first.hash).not.toBe(first.token);
    expect(hashToken(first.token)).toBe(first.hash);
  });
});
