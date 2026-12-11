import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from '../src/app.ts';

/**
 * Vercel serverless entry point.
 *
 * The Express app is created once per lambda instance (rate limiters, Prisma
 * pool and Redis client are reused across warm invocations). All routes are
 * rewritten to this function by `vercel.json`.
 */
let appPromise: ReturnType<typeof createApp> | null = null;

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    appPromise ??= createApp();
    const app = await appPromise;
    (app as unknown as (request: IncomingMessage, response: ServerResponse) => void)(req, res);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ error: 'API failed to start', detail: message }));
    }
  }
}
