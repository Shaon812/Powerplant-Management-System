import pino from 'pino';
import { env } from '../config/env.ts';

// pino-pretty is a development-only dependency. Never load it on Vercel (or any
// serverless runtime where NODE_ENV may not be set to production) because the
// transport target is resolved at startup and would crash the function.
const isVercel = Boolean(process.env.VERCEL);
const usePrettyLogs = env.NODE_ENV === 'development' && !isVercel;

export const logger = pino({
  level: env.LOG_LEVEL,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
      'password',
      'currentPassword',
      'newPassword',
      'token',
      'refreshToken',
    ],
    censor: '[REDACTED]',
  },
  transport: usePrettyLogs
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
          singleLine: false,
        },
      }
    : undefined,
});
