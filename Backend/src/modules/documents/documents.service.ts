import type { Prisma } from '../../generated/prisma/client.ts';
import { recordAudit } from '../../lib/audit.ts';
import type { ServiceContext } from '../../lib/context.ts';
import { ConflictError, NotFoundError, UnprocessableEntityError } from '../../lib/errors.ts';
import { buildPaginationMeta, getPagination, sortField, sortOrder } from '../../lib/pagination.ts';
import { prisma } from '../../lib/prisma.ts';
import { nextSequence } from '../../lib/sequence.ts';
import { auditMeta } from '../../lib/serialize.ts';
import {
  deleteStoredDocumentFile,
  documentFileExists,
  readDocumentFile,
  storeDocumentFile,
} from '../../lib/storage.ts';
import type { AuthUser } from '../../types/auth.ts';
import * as repository from './documents.repository.ts';
import type {
  CreateCategoryInput,
  CreateDocumentInput,
  CreateDocumentVersionInput,
  ListDocumentsQuery,
  UpdateCategoryInput,
  UpdateDocumentInput,
} from './documents.validation.ts';

function serializeDocument<T extends { sizeBytes: bigint; versions?: Array<{ sizeBytes: bigint }> }>(
  document: T,
) {
  return {
    ...document,
    sizeBytes: Number(document.sizeBytes),
    ...(document.versions
      ? { versions: document.versions.map((version) => ({ ...version, sizeBytes: Number(version.sizeBytes) })) }
      : {}),
  };
}

async function getDocument(id: string) {
  const document = await repository.findDocument(id);
  if (!document) throw new NotFoundError('Document');
  return document;
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export async function listCategories(_actor: AuthUser, query: { parentId?: string; search?: string }) {
  return repository.listCategories({
    ...(query.parentId ? { parentId: query.parentId } : {}),
    ...(query.search
      ? {
          OR: [
            { code: { contains: query.search, mode: 'insensitive' } },
            { name: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  });
}

export async function createCategory(input: CreateCategoryInput, context: ServiceContext) {
  if (input.parentId) {
    const parent = await repository.findCategory(input.parentId);
    if (!parent) {
      throw new UnprocessableEntityError('Parent category does not exist', {
        parentId: input.parentId,
      });
    }
  }

  try {
    const category = await prisma.documentCategory.create({
      data: {
        code: input.code,
        name: input.name,
        parentId: input.parentId ?? null,
      },
      include: repository.categoryInclude,
    });

    await recordAudit({
      ...auditMeta(context),
      action: 'document_category.created',
      entityType: 'DocumentCategory',
      entityId: category.id,
      after: category,
    });

    return category;
  } catch (error) {
    if ((error as { code?: string }).code === 'P2002') {
      throw new ConflictError('A document category with this code already exists');
    }
    throw error;
  }
}

export async function updateCategory(
  id: string,
  input: UpdateCategoryInput,
  context: ServiceContext,
) {
  const existing = await repository.findCategory(id);
  if (!existing) throw new NotFoundError('Document category');

  if (input.parentId) {
    if (input.parentId === id) {
      throw new UnprocessableEntityError('A category cannot be its own parent');
    }
    const parent = await repository.findCategory(input.parentId);
    if (!parent) {
      throw new UnprocessableEntityError('Parent category does not exist', {
        parentId: input.parentId,
      });
    }
  }

  const category = await prisma.documentCategory.update({
    where: { id },
    data: {
      ...(input.code !== undefined ? { code: input.code } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.parentId !== undefined ? { parentId: input.parentId } : {}),
    },
    include: repository.categoryInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'document_category.updated',
    entityType: 'DocumentCategory',
    entityId: id,
    before: existing,
    after: category,
  });

  return category;
}

// ---------------------------------------------------------------------------
// Documents
// ---------------------------------------------------------------------------

const DOCUMENT_SORTABLE = ['title', 'code', 'createdAt', 'expiresAt'];

export async function listDocuments(_actor: AuthUser, query: ListDocumentsQuery) {
  const { skip, take, page, limit } = getPagination(query);

  const where: Prisma.DocumentWhereInput = {
    deletedAt: null,
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.search
      ? {
          OR: [
            { code: { contains: query.search, mode: 'insensitive' } },
            { title: { contains: query.search, mode: 'insensitive' } },
            { description: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
    ...(query.expiringBefore ? { expiresAt: { lte: query.expiringBefore } } : {}),
  };

  const field = sortField(query.sort, DOCUMENT_SORTABLE, 'createdAt');
  const direction = sortOrder(query.sort);

  const [items, total] = await Promise.all([
    repository.listDocuments(where, skip, take, { [field]: direction }),
    repository.countDocuments(where),
  ]);

  return { items: items.map(serializeDocument), meta: buildPaginationMeta(total, page, limit) };
}

export async function getDocumentById(_actor: AuthUser, id: string) {
  return serializeDocument(await getDocument(id));
}

export async function createDocument(input: CreateDocumentInput, context: ServiceContext) {
  if (input.categoryId) {
    const category = await repository.findCategory(input.categoryId);
    if (!category) {
      throw new UnprocessableEntityError('Document category does not exist', {
        categoryId: input.categoryId,
      });
    }
  }

  const code = input.code ?? (await nextSequence('DOC'));

  try {
    const document = await prisma.document.create({
      data: {
        code,
        title: input.title,
        description: input.description ?? null,
        categoryId: input.categoryId ?? null,
        status: input.submit ? 'PENDING_APPROVAL' : 'DRAFT',
        ownerId: context.actor.id,
        storageKey: input.storageKey,
        fileName: input.fileName,
        mimeType: input.mimeType,
        sizeBytes: BigInt(input.sizeBytes),
        checksum: input.checksum ?? null,
        expiresAt: input.expiresAt ?? null,
        versions: {
          create: {
            version: 1,
            storageKey: input.storageKey,
            fileName: input.fileName,
            mimeType: input.mimeType,
            sizeBytes: BigInt(input.sizeBytes),
            checksum: input.checksum ?? null,
            uploadedById: context.actor.id,
          },
        },
        ...(input.links && input.links.length > 0
          ? {
              links: {
                create: input.links.map((link) => ({
                  entityType: link.entityType,
                  entityId: link.entityId,
                })),
              },
            }
          : {}),
      },
      include: repository.documentInclude,
    });

    await recordAudit({
      ...auditMeta(context),
      action: 'document.created',
      entityType: 'Document',
      entityId: document.id,
      after: serializeDocument(document),
    });

    return serializeDocument(document);
  } catch (error) {
    if ((error as { code?: string }).code === 'P2002') {
      throw new ConflictError('A document with this code already exists');
    }
    throw error;
  }
}

export async function updateDocument(
  id: string,
  input: UpdateDocumentInput,
  context: ServiceContext,
) {
  const existing = await getDocument(id);
  if (existing.status === 'ARCHIVED') throw new ConflictError('Archived documents cannot be edited');

  if (input.categoryId) {
    const category = await repository.findCategory(input.categoryId);
    if (!category) {
      throw new UnprocessableEntityError('Document category does not exist', {
        categoryId: input.categoryId,
      });
    }
  }

  const document = await prisma.document.update({
    where: { id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
      ...(input.expiresAt !== undefined ? { expiresAt: input.expiresAt } : {}),
    },
    include: repository.documentInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'document.updated',
    entityType: 'Document',
    entityId: id,
    before: serializeDocument(existing),
    after: serializeDocument(document),
  });

  return serializeDocument(document);
}

export async function createDocumentVersion(
  id: string,
  input: CreateDocumentVersionInput,
  context: ServiceContext,
) {
  const existing = await getDocument(id);
  if (existing.status === 'ARCHIVED') throw new ConflictError('Archived documents cannot be versioned');

  const nextVersion = existing.version + 1;

  const document = await prisma.$transaction(async (tx) => {
    await tx.documentVersion.create({
      data: {
        documentId: id,
        version: nextVersion,
        storageKey: input.storageKey,
        fileName: input.fileName,
        mimeType: input.mimeType,
        sizeBytes: BigInt(input.sizeBytes),
        checksum: input.checksum ?? null,
        uploadedById: context.actor.id,
      },
    });

    return tx.document.update({
      where: { id },
      data: {
        version: nextVersion,
        storageKey: input.storageKey,
        fileName: input.fileName,
        mimeType: input.mimeType,
        sizeBytes: BigInt(input.sizeBytes),
        checksum: input.checksum ?? null,
        status: 'DRAFT',
        approvedById: null,
        approvedAt: null,
      },
      include: repository.documentInclude,
    });
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'document.version_created',
    entityType: 'Document',
    entityId: id,
    after: { version: nextVersion },
  });

  return serializeDocument(document);
}

/**
 * Stores the uploaded binary and records it as the next document version.
 * The file is written before the row so a crash leaves an orphan file at worst
 * (best-effort removed on failure), never a row pointing at missing content.
 */
export async function uploadDocumentContent(
  id: string,
  input: { content: Buffer; fileName?: string; mimeType?: string },
  context: ServiceContext,
) {
  const existing = await getDocument(id);
  if (existing.status === 'ARCHIVED') {
    throw new ConflictError('Archived documents cannot be versioned');
  }
  if (input.content.length === 0) {
    throw new UnprocessableEntityError('Uploaded content is empty');
  }

  const nextVersion = existing.version + 1;
  const fileName = input.fileName ?? existing.fileName;
  const mimeType = input.mimeType ?? existing.mimeType;

  const stored = await storeDocumentFile({
    documentId: id,
    version: nextVersion,
    fileName,
    content: input.content,
  });

  try {
    const document = await prisma.$transaction(async (tx) => {
      await tx.documentVersion.create({
        data: {
          documentId: id,
          version: nextVersion,
          storageKey: stored.storageKey,
          fileName,
          mimeType,
          sizeBytes: BigInt(stored.sizeBytes),
          checksum: stored.checksum,
          uploadedById: context.actor.id,
        },
      });

      return tx.document.update({
        where: { id },
        data: {
          version: nextVersion,
          storageKey: stored.storageKey,
          fileName,
          mimeType,
          sizeBytes: BigInt(stored.sizeBytes),
          checksum: stored.checksum,
          status: 'DRAFT',
          approvedById: null,
          approvedAt: null,
        },
        include: repository.documentInclude,
      });
    });

    await recordAudit({
      ...auditMeta(context),
      action: 'document.content_uploaded',
      entityType: 'Document',
      entityId: id,
      after: {
        version: nextVersion,
        fileName,
        mimeType,
        sizeBytes: stored.sizeBytes,
        checksum: stored.checksum,
      },
    });

    return serializeDocument(document);
  } catch (error) {
    await deleteStoredDocumentFile(stored.storageKey);
    throw error;
  }
}

export async function getDocumentContent(_actor: AuthUser, id: string) {
  const document = await getDocument(id);
  if (!(await documentFileExists(document.storageKey))) {
    throw new NotFoundError('Document content');
  }

  const { buffer } = await readDocumentFile(document.storageKey);
  return {
    buffer,
    fileName: document.fileName,
    mimeType: document.mimeType,
    sizeBytes: buffer.length,
  };
}

export async function decideDocument(
  id: string,
  decision: 'APPROVED' | 'REJECTED',
  comment: string | undefined,
  context: ServiceContext,
) {
  const existing = await getDocument(id);
  if (existing.status !== 'PENDING_APPROVAL') {
    throw new ConflictError('Only documents pending approval can be decided');
  }

  const document = await prisma.document.update({
    where: { id },
    data: {
      status: decision,
      approvedById: decision === 'APPROVED' ? context.actor.id : null,
      approvedAt: decision === 'APPROVED' ? new Date() : null,
    },
    include: repository.documentInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: `document.${decision.toLowerCase()}`,
    entityType: 'Document',
    entityId: id,
    after: { comment: comment ?? null },
  });

  return serializeDocument(document);
}

export async function addDocumentLink(
  id: string,
  input: { entityType: string; entityId: string },
  context: ServiceContext,
) {
  await getDocument(id);

  const link = await prisma.documentLink.create({
    data: { documentId: id, entityType: input.entityType, entityId: input.entityId },
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'document.linked',
    entityType: 'DocumentLink',
    entityId: link.id,
    after: link,
  });

  return link;
}

export async function archiveDocument(id: string, context: ServiceContext): Promise<void> {
  const existing = await getDocument(id);

  await prisma.document.update({
    where: { id },
    data: { status: 'ARCHIVED', deletedAt: new Date() },
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'document.archived',
    entityType: 'Document',
    entityId: id,
    before: serializeDocument(existing),
  });
}
