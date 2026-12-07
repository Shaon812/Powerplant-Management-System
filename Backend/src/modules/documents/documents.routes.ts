import express, { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.ts';
import { authorize } from '../../middleware/authorize.ts';
import { csrfProtection } from '../../middleware/csrf.ts';
import { validate } from '../../middleware/validate.ts';
import * as controller from './documents.controller.ts';
import {
  addDocumentLinkSchema,
  createCategorySchema,
  createDocumentSchema,
  createDocumentVersionSchema,
  decideDocumentSchema,
  documentIdParamSchema,
  listCategoriesQuerySchema,
  listDocumentsQuerySchema,
  updateCategorySchema,
  updateDocumentSchema,
} from './documents.validation.ts';

export const documentRoutes = Router();

documentRoutes.use(authenticate);

// Categories ----------------------------------------------------------------
documentRoutes.get(
  '/document-categories',
  authorize('document:read'),
  validate(listCategoriesQuerySchema, 'query'),
  controller.listCategories,
);
documentRoutes.post(
  '/document-categories',
  authorize('document:create'),
  csrfProtection,
  validate(createCategorySchema),
  controller.createCategory,
);
documentRoutes.patch(
  '/document-categories/:id',
  authorize('document:update'),
  csrfProtection,
  validate(documentIdParamSchema, 'params'),
  validate(updateCategorySchema),
  controller.updateCategory,
);

// Documents -----------------------------------------------------------------
documentRoutes.get(
  '/documents',
  authorize('document:read'),
  validate(listDocumentsQuerySchema, 'query'),
  controller.listDocuments,
);
documentRoutes.post(
  '/documents',
  authorize('document:create'),
  csrfProtection,
  validate(createDocumentSchema),
  controller.createDocument,
);
documentRoutes.get(
  '/documents/:id',
  authorize('document:read'),
  validate(documentIdParamSchema, 'params'),
  controller.getDocument,
);
documentRoutes.get(
  '/documents/:id/content',
  authorize('document:read'),
  validate(documentIdParamSchema, 'params'),
  controller.downloadDocumentContent,
);
documentRoutes.put(
  '/documents/:id/content',
  authorize('document:update'),
  csrfProtection,
  validate(documentIdParamSchema, 'params'),
  express.raw({ type: () => true, limit: '25mb' }),
  controller.uploadDocumentContent,
);
documentRoutes.patch(
  '/documents/:id',
  authorize('document:update'),
  csrfProtection,
  validate(documentIdParamSchema, 'params'),
  validate(updateDocumentSchema),
  controller.updateDocument,
);
documentRoutes.delete(
  '/documents/:id',
  authorize('document:update'),
  csrfProtection,
  validate(documentIdParamSchema, 'params'),
  controller.archiveDocument,
);
documentRoutes.post(
  '/documents/:id/versions',
  authorize('document:update'),
  csrfProtection,
  validate(documentIdParamSchema, 'params'),
  validate(createDocumentVersionSchema),
  controller.createDocumentVersion,
);
documentRoutes.post(
  '/documents/:id/decision',
  authorize('document:approve'),
  csrfProtection,
  validate(documentIdParamSchema, 'params'),
  validate(decideDocumentSchema),
  controller.decideDocument,
);
documentRoutes.post(
  '/documents/:id/links',
  authorize('document:update'),
  csrfProtection,
  validate(documentIdParamSchema, 'params'),
  validate(addDocumentLinkSchema),
  controller.addDocumentLink,
);
