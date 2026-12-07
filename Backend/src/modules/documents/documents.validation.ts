import { z } from 'zod';
import { paginationSchema } from '../../lib/pagination.ts';

export const documentIdParamSchema = z.object({ id: z.string().uuid() });

export const documentStatusEnum = z.enum([
  'DRAFT',
  'PENDING_APPROVAL',
  'APPROVED',
  'REJECTED',
  'ARCHIVED',
  'EXPIRED',
]);

export const listCategoriesQuerySchema = z.object({
  parentId: z.string().uuid().optional(),
  search: z.string().trim().max(200).optional(),
});

export const createCategorySchema = z.object({
  code: z.string().trim().min(1).max(60),
  name: z.string().trim().min(1).max(160),
  parentId: z.string().uuid().optional(),
});

export const updateCategorySchema = z
  .object({
    code: z.string().trim().min(1).max(60).optional(),
    name: z.string().trim().min(1).max(160).optional(),
    parentId: z.string().uuid().nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export const documentLinkSchema = z.object({
  entityType: z.string().trim().min(1).max(60),
  entityId: z.string().uuid(),
});

export const listDocumentsQuerySchema = paginationSchema.extend({
  categoryId: z.string().uuid().optional(),
  status: documentStatusEnum.optional(),
  search: z.string().trim().max(200).optional(),
  expiringBefore: z.coerce.date().optional(),
  sort: z.string().trim().max(60).optional(),
});

export const createDocumentSchema = z.object({
  code: z.string().trim().min(1).max(60).optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(4000).optional(),
  categoryId: z.string().uuid().optional(),
  storageKey: z.string().trim().min(1).max(500),
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1).max(120),
  sizeBytes: z.number().int().positive(),
  checksum: z.string().trim().max(128).optional(),
  expiresAt: z.coerce.date().optional(),
  submit: z.boolean().default(false),
  links: z.array(documentLinkSchema).max(50).optional(),
});

export const updateDocumentSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(4000).nullable().optional(),
    categoryId: z.string().uuid().nullable().optional(),
    expiresAt: z.coerce.date().nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export const createDocumentVersionSchema = z.object({
  storageKey: z.string().trim().min(1).max(500),
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1).max(120),
  sizeBytes: z.number().int().positive(),
  checksum: z.string().trim().max(128).optional(),
});

export const decideDocumentSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  comment: z.string().trim().max(2000).optional(),
});

export const addDocumentLinkSchema = documentLinkSchema;

export type ListDocumentsQuery = z.infer<typeof listDocumentsQuerySchema>;
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type CreateDocumentInput = z.infer<typeof createDocumentSchema>;
export type UpdateDocumentInput = z.infer<typeof updateDocumentSchema>;
export type CreateDocumentVersionInput = z.infer<typeof createDocumentVersionSchema>;
