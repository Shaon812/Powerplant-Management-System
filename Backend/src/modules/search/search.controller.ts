import type { Request, Response } from 'express';
import { sendData } from '../../lib/response.ts';
import { globalSearch } from './search.service.ts';
import type { SearchQuery } from './search.validation.ts';

export async function search(req: Request, res: Response): Promise<void> {
  const result = await globalSearch(req.auth!.user, req.validated.query as SearchQuery);
  sendData(res, result);
}
