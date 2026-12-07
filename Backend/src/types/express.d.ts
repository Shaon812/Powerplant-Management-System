import type { AuthContext, ValidatedRequestData } from './auth.ts';

declare global {
  namespace Express {
    interface Request {
      requestId: string;
      auth?: AuthContext;
      validated: ValidatedRequestData;
    }
  }
}

export {};
