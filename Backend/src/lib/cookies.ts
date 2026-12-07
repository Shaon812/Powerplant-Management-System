import type { Response } from 'express';
import { env } from '../config/env.ts';
import { COOKIES, REFRESH_COOKIE_PATH } from '../config/constants.ts';

interface AuthCookieInput {
  accessToken: string;
  refreshToken: string;
  csrfToken: string;
  refreshExpiresAt: Date;
}

function baseCookieOptions() {
  return {
    secure: env.COOKIE_SECURE,
    sameSite: 'lax' as const,
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  };
}

export function setAuthCookies(res: Response, input: AuthCookieInput): void {
  res.cookie(COOKIES.access, input.accessToken, {
    ...baseCookieOptions(),
    httpOnly: true,
    path: '/',
    maxAge: env.ACCESS_TOKEN_TTL_SECONDS * 1000,
  });

  res.cookie(COOKIES.refresh, input.refreshToken, {
    ...baseCookieOptions(),
    httpOnly: true,
    sameSite: 'strict',
    path: REFRESH_COOKIE_PATH,
    expires: input.refreshExpiresAt,
  });

  res.cookie(COOKIES.csrf, input.csrfToken, {
    ...baseCookieOptions(),
    httpOnly: false,
    path: '/',
    maxAge: env.ACCESS_TOKEN_TTL_SECONDS * 1000,
  });
}

export function clearAuthCookies(res: Response): void {
  res.clearCookie(COOKIES.access, {
    ...baseCookieOptions(),
    httpOnly: true,
    path: '/',
  });
  res.clearCookie(COOKIES.refresh, {
    ...baseCookieOptions(),
    httpOnly: true,
    sameSite: 'strict',
    path: REFRESH_COOKIE_PATH,
  });
  res.clearCookie(COOKIES.csrf, {
    ...baseCookieOptions(),
    httpOnly: false,
    path: '/',
  });
}
