import { env } from '../config/env.ts';
import { AppError, UnauthorizedError } from './errors.ts';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const FIREBASE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;

export interface FirebaseIdentity {
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName?: string;
  photoUrl?: string;
}

export async function verifyFirebaseIdToken(idToken: string): Promise<FirebaseIdentity> {
  if (!env.FIREBASE_PROJECT_ID) {
    throw new AppError(
      503,
      'FIREBASE_NOT_CONFIGURED',
      'Firebase authentication is not configured on this server',
    );
  }

  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(FIREBASE_JWKS_URL));
  }

  try {
    const { payload } = await jwtVerify(idToken, jwks, {
      issuer: `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`,
      audience: env.FIREBASE_PROJECT_ID,
      algorithms: ['RS256'],
    });

    if (
      typeof payload.sub !== 'string' ||
      payload.sub.length === 0 ||
      typeof payload.email !== 'string' ||
      payload.email_verified !== true
    ) {
      throw new UnauthorizedError('Firebase token is missing a verified email address');
    }

    return {
      uid: payload.sub,
      email: payload.email.toLowerCase(),
      emailVerified: true,
      displayName: typeof payload.name === 'string' ? payload.name : undefined,
      photoUrl: typeof payload.picture === 'string' ? payload.picture : undefined,
    };
  } catch (error) {
    if (error instanceof UnauthorizedError) throw error;
    throw new UnauthorizedError('Invalid Firebase ID token');
  }
}
