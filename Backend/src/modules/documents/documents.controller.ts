import type { Request, Response } from 'express';
import { contextFromRequest } from '../../lib/context.ts';
import { UnprocessableEntityError } from '../../lib/errors.ts';
import { sendCreated, sendData, sendNoContent } from '../../lib/response.ts';
import * as service from './documents.service.ts';
import type {
  CreateCategoryInput,
  CreateDocumentInput,
  CreateDocumentVersionInput,
  ListDocumentsQuery,
  UpdateCategoryInput,
  UpdateDocumentInput,
} from './documents.validation.ts';

function paramId(req: Request): string {
  return (req.validated.params as { id: string }).id;
}

export async function listCategories(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as { parentId?: string; search?: string };
  sendData(res, await service.listCategories(req.auth!.user, query));
}

export async function createCategory(req: Request, res: Response): Promise<void> {
  sendCreated(res, await service.createCategory(req.validated.body as CreateCategoryInput, contextFromRequest(req)));
}

export async function updateCategory(req: Request, res: Response): Promise<void> {
  sendData(
    res,
    await service.updateCategory(paramId(req), req.validated.body as UpdateCategoryInput, contextFromRequest(req)),
  );
}

export async function listDocuments(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListDocumentsQuery;
  const result = await service.listDocuments(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function getDocument(req: Request, res: Response): Promise<void> {
  sendData(res, await service.getDocumentById(req.auth!.user, paramId(req)));
}

export async function createDocument(req: Request, res: Response): Promise<void> {
  sendCreated(res, await service.createDocument(req.validated.body as CreateDocumentInput, contextFromRequest(req)));
}

export async function updateDocument(req: Request, res: Response): Promise<void> {
  sendData(
    res,
    await service.updateDocument(paramId(req), req.validated.body as UpdateDocumentInput, contextFromRequest(req)),
  );
}

export async function createDocumentVersion(req: Request, res: Response): Promise<void> {
  sendCreated(
    res,
    await service.createDocumentVersion(
      paramId(req),
      req.validated.body as CreateDocumentVersionInput,
      contextFromRequest(req),
    ),
  );
}

export async function uploadDocumentContent(req: Request, res: Response): Promise<void> {
  if (!Buffer.isBuffer(req.body)) {
    throw new UnprocessableEntityError('Expected a binary request body (application/octet-stream)');
  }

  const fileName = req.get('x-file-name')?.trim() || undefined;
  const mimeType = req.get('x-mime-type')?.trim() || undefined;

  sendCreated(
    res,
    await service.uploadDocumentContent(
      paramId(req),
      { content: req.body, fileName, mimeType },
      contextFromRequest(req),
    ),
  );
}

export async function downloadDocumentContent(req: Request, res: Response): Promise<void> {
  const file = await service.getDocumentContent(req.auth!.user, paramId(req));
  const safeName = file.fileName.replace(/["\\\r\n]/g, '_');

  res.setHeader('Content-Type', file.mimeType);
  res.setHeader('Content-Length', String(file.sizeBytes));
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
  );
  res.send(file.buffer);
}

export async function decideDocument(req: Request, res: Response): Promise<void> {
  const { decision, comment } = req.validated.body as { decision: 'APPROVED' | 'REJECTED'; comment?: string };
  sendData(res, await service.decideDocument(paramId(req), decision, comment, contextFromRequest(req)));
}

export async function addDocumentLink(req: Request, res: Response): Promise<void> {
  const body = req.validated.body as { entityType: string; entityId: string };
  sendCreated(res, await service.addDocumentLink(paramId(req), body, contextFromRequest(req)));
}

export async function archiveDocument(req: Request, res: Response): Promise<void> {
  await service.archiveDocument(paramId(req), contextFromRequest(req));
  sendNoContent(res);
}
