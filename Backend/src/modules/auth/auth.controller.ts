import type { Request, Response } from 'express';
import { COOKIES } from '../../config/constants.ts';
import { clearAuthCookies, setAuthCookies } from '../../lib/cookies.ts';
import { sendData, sendNoContent } from '../../lib/response.ts';
import * as service from './auth.service.ts';
import type { ChangePasswordInput, FirebaseInput, LoginInput } from './auth.validation.ts';

export async function login(req: Request, res: Response): Promise<void> {
  const input = req.validated.body as LoginInput;
  const result = await service.login(input, req);
  setAuthCookies(res, result);
  sendData(res, { user: result.user });
}

export async function firebase(req: Request, res: Response): Promise<void> {
  const input = req.validated.body as FirebaseInput;
  const result = await service.firebaseLogin(input.idToken, req);
  setAuthCookies(res, result);
  sendData(res, { user: result.user });
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const token = req.cookies?.[COOKIES.refresh] as string | undefined;
  const result = await service.refresh(token ?? '', req);
  setAuthCookies(res, result);
  sendData(res, { user: result.user });
}

export async function logout(req: Request, res: Response): Promise<void> {
  const refreshToken = req.cookies?.[COOKIES.refresh] as string | undefined;
  await service.logout(refreshToken, req.auth?.sessionId, req);
  clearAuthCookies(res);
  sendNoContent(res);
}

export async function logoutAll(req: Request, res: Response): Promise<void> {
  await service.logoutAll(req.auth!.user.id, req);
  clearAuthCookies(res);
  sendNoContent(res);
}

export async function me(req: Request, res: Response): Promise<void> {
  sendData(res, { user: req.auth!.user });
}

export async function changePassword(req: Request, res: Response): Promise<void> {
  const input = req.validated.body as ChangePasswordInput;
  await service.changePassword(req.auth!.user.id, input, req);
  clearAuthCookies(res);
  sendNoContent(res);
}

export async function sessions(req: Request, res: Response): Promise<void> {
  const data = await service.listSessions(req.auth!.user.id);
  sendData(res, data);
}

export async function revokeSession(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  await service.revokeSession(req.auth!.user.id, params.id, req);
  sendNoContent(res);
}
