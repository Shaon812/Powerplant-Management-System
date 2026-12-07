import { createHash } from 'node:crypto';
import { mkdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.ts';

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

export function storageRoot(): string {
  return root;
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
  const checksum = createHash('sha256').update(input.content).digest('hex');
  const fileName = safeFileName(input.fileName);
  // Content-addressed suffix keeps repeated uploads from overwriting history.
  const storageKey = path.posix.join(
    input.documentId,
    `v${input.version}`,
    `${checksum.slice(0, 12)}-${fileName}`,
  );
  const absolute = absolutePath(storageKey);

  await mkdir(path.dirname(absolute), { recursive: true });
  await writeFile(absolute, input.content);

  return { storageKey, sizeBytes: input.content.length, checksum };
}

export async function readDocumentFile(storageKey: string): Promise<DocumentFileContent> {
  const absolute = absolutePath(storageKey);
  const buffer = await readFile(absolute);
  return { buffer, sizeBytes: buffer.length };
}

export async function documentFileExists(storageKey: string): Promise<boolean> {
  try {
    const info = await stat(absolutePath(storageKey));
    return info.isFile();
  } catch {
    return false;
  }
}

export async function deleteStoredDocumentFile(storageKey: string): Promise<void> {
  try {
    await unlink(absolutePath(storageKey));
  } catch {
    // Best-effort cleanup; a missing file is already the desired end state.
  }
}
