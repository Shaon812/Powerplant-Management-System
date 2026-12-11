import { createHash } from 'node:crypto';
import { mkdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { del, get, head, put } from '@vercel/blob';
import { env } from '../config/env.ts';
import { ServiceUnavailableError } from './errors.ts';

export interface StoredDocumentFile {
  storageKey: string;
  sizeBytes: number;
  checksum: string;
}

export interface DocumentFileContent {
  buffer: Buffer;
  sizeBytes: number;
}

const root = path.resolve(env.DOCUMENT_STORAGE_DIR);
const onVercel = Boolean(process.env.VERCEL);
const hasBlobCredentials = Boolean(
  process.env.BLOB_READ_WRITE_TOKEN ||
    (process.env.BLOB_STORE_ID && process.env.VERCEL_OIDC_TOKEN),
);
// On Vercel, never fall back to the local filesystem: it is ephemeral/read-only
// and would make uploads disappear after the request. Auto-detect a connected
// Blob store, otherwise fail with a clear configuration message.
const usesBlob =
  env.DOCUMENT_STORAGE_DRIVER === 'vercel-blob' || (onVercel && hasBlobCredentials);

function assertStorageConfigured(): void {
  if (onVercel && !usesBlob) {
    throw new ServiceUnavailableError(
      'Document storage is not configured for this deployment. Connect a private Vercel Blob store to the backend project, set DOCUMENT_STORAGE_DRIVER=vercel-blob, and redeploy.',
    );
  }
}

export function documentStorageStatus(): { driver: 'local' | 'vercel-blob'; configured: boolean } {
  return {
    driver: usesBlob ? 'vercel-blob' : 'local',
    configured: !onVercel || usesBlob,
  };
}

export function storageRoot(): string {
  return usesBlob ? 'vercel-blob://documents' : root;
}

export function storageDriver(): 'local' | 'vercel-blob' {
  return usesBlob ? 'vercel-blob' : 'local';
}

function safeFileName(fileName: string): string {
  const base = path.basename(fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
  return base.slice(0, 120) || 'document.bin';
}

/**
 * Maps a database `storageKey` to an absolute path and refuses anything that
 * escapes the configured storage root (path traversal).
 */
function absolutePath(storageKey: string): string {
  const absolute = path.resolve(root, storageKey);
  const relative = path.relative(root, absolute);
  if (relative === '' || relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error('Invalid document storage key');
  }
  return absolute;
}

export async function storeDocumentFile(input: {
  documentId: string;
  version: number;
  fileName: string;
  content: Buffer;
}): Promise<StoredDocumentFile> {
  assertStorageConfigured();
  const checksum = createHash('sha256').update(input.content).digest('hex');
  const fileName = safeFileName(input.fileName);
  // Content-addressed suffix keeps repeated uploads from overwriting history.
  const storageKey = path.posix.join(
    input.documentId,
    `v${input.version}`,
    `${checksum.slice(0, 12)}-${fileName}`,
  );

  if (usesBlob) {
    await put(storageKey, input.content, {
      access: 'private',
      addRandomSuffix: false,
      // Avoid overwriting history if the same checksum is uploaded twice.
      allowOverwrite: true,
      contentType: 'application/octet-stream',
    });
    return { storageKey, sizeBytes: input.content.length, checksum };
  }

  const absolute = absolutePath(storageKey);
  await mkdir(path.dirname(absolute), { recursive: true });
  await writeFile(absolute, input.content);

  return { storageKey, sizeBytes: input.content.length, checksum };
}

export async function readDocumentFile(storageKey: string): Promise<DocumentFileContent> {
  assertStorageConfigured();
  if (usesBlob) {
    const result = await get(storageKey, { access: 'private' });
    if (!result || result.statusCode !== 200 || !result.stream) {
      throw new Error('Stored document file was not found');
    }
    const buffer = Buffer.from(await new Response(result.stream).arrayBuffer());
    return { buffer, sizeBytes: buffer.length };
  }

  const absolute = absolutePath(storageKey);
  const buffer = await readFile(absolute);
  return { buffer, sizeBytes: buffer.length };
}

export async function documentFileExists(storageKey: string): Promise<boolean> {
  assertStorageConfigured();
  if (usesBlob) {
    try {
      await head(storageKey);
      return true;
    } catch {
      return false;
    }
  }

  try {
    const info = await stat(absolutePath(storageKey));
    return info.isFile();
  } catch {
    return false;
  }
}

export async function deleteStoredDocumentFile(storageKey: string): Promise<void> {
  if (usesBlob) {
    try {
      await del(storageKey);
    } catch {
      // Best-effort cleanup; a missing blob is already the desired end state.
    }
    return;
  }

  try {
    await unlink(absolutePath(storageKey));
  } catch {
    // Best-effort cleanup; a missing file is already the desired end state.
  }
}
