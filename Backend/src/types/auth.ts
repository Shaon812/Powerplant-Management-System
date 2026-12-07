export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  tokenVersion: number;
  departmentId: string | null;
  roles: string[];
  permissions: string[];
  plantIds: string[];
  isSuperAdmin: boolean;
}

export interface AuthContext {
  user: AuthUser;
  sessionId: string;
  /** How the access token arrived: Authorization header or HttpOnly cookie. */
  source: 'bearer' | 'cookie';
}

export interface ValidatedRequestData {
  body?: unknown;
  query?: unknown;
  params?: unknown;
}
