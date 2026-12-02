import type { Language, WritingDocument } from '../types';

export type SyncPermissionMode = 'read' | 'readwrite';
export type SyncPermissionState = 'granted' | 'denied' | 'prompt';

export interface SyncWritableFileStream {
  write(data: string): Promise<void>;
  close(): Promise<void>;
}

export interface SyncFileHandle {
  kind: 'file';
  name: string;
  getFile(): Promise<File>;
  createWritable(): Promise<SyncWritableFileStream>;
}

export interface SyncDirectoryHandle {
  kind: 'directory';
  name: string;
  values(): AsyncIterableIterator<SyncFileHandle | SyncDirectoryHandle>;
  getFileHandle(name: string, options?: { create?: boolean }): Promise<SyncFileHandle>;
  removeEntry(name: string): Promise<void>;
  queryPermission?(desc?: { mode?: SyncPermissionMode }): Promise<SyncPermissionState>;
  requestPermission?(desc?: { mode?: SyncPermissionMode }): Promise<SyncPermissionState>;
}

export interface SyncManifestEntry {
  id: string;
  filename: string;
  createdAt: number;
  updatedAt: number;
  customTitle?: string;
  tags?: string[];
  reflection?: string;
  contentHash: string;
  deletedAt?: number;
}

export interface SyncManifest {
  version: 1;
  updatedAt: number;
  docs: Record<string, SyncManifestEntry>;
}

export interface FolderBaselineDoc {
  filename: string;
  contentHash: string;
  updatedAt: number;
}

export interface FolderBaseline {
  folderName: string;
  docs: Record<string, FolderBaselineDoc>;
}

export interface FolderSyncResult {
  documents: WritingDocument[];
  preferredActiveDocId: string | null;
  syncedCount: number;
  conflictsCreated: number;
  changed: boolean;
}

interface BackupPayloadV1 {
  app: 'OnlyType';
  version: 1;
  exportedAt: number;
  documents: WritingDocument[];
}

const DB_NAME = 'onlytype_folder_sync_db';
const DB_VERSION = 1;
const STORE_NAME = 'handles';
const HANDLE_KEY = 'sync_directory';

const MANIFEST_FILENAME = '.onlytype-meta.json';
const BASELINE_STORAGE_KEY = 'onlytype_folder_sync_baseline_v1';
const TOMBSTONE_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

export function isFolderSyncSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker === 'function'
  );
}

function openHandleDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function loadSavedDirectoryHandle(): Promise<SyncDirectoryHandle | null> {
  try {
    const db = await openHandleDb();
    return await new Promise<SyncDirectoryHandle | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(HANDLE_KEY);
      req.onsuccess = () => resolve((req.result as SyncDirectoryHandle | undefined) ?? null);
      req.onerror = () => reject(req.error ?? new Error('Failed to load directory handle'));
      tx.oncomplete = () => db.close();
    });
  } catch {
    return null;
  }
}

export async function saveDirectoryHandle(handle: SyncDirectoryHandle): Promise<void> {
  try {
    const db = await openHandleDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(handle, HANDLE_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error('Failed to save directory handle'));
      };
    });
  } catch {
    // Ignore persistence errors
  }
}

export async function clearSavedDirectoryHandle(): Promise<void> {
  try {
    const db = await openHandleDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(HANDLE_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error('Failed to clear directory handle'));
      };
    });
  } catch {
    // Ignore persistence errors
  }
  try {
    window.localStorage.removeItem(BASELINE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export async function pickSyncDirectory(): Promise<SyncDirectoryHandle> {
  const picker = (
    window as unknown as {
      showDirectoryPicker?: (opts?: {
        id?: string;
        mode?: SyncPermissionMode;
      }) => Promise<SyncDirectoryHandle>;
    }
  ).showDirectoryPicker;
  if (typeof picker !== 'function') {
    throw new Error('Directory picker is not supported in this browser');
  }
  return await picker({ id: 'onlytype-cloud-sync', mode: 'readwrite' });
}

export async function queryDirectoryPermission(
  handle: SyncDirectoryHandle
): Promise<SyncPermissionState> {
  if (typeof handle.queryPermission === 'function') {
    try {
      return await handle.queryPermission({ mode: 'readwrite' });
    } catch {
      return 'prompt';
    }
  }
  return 'granted';
}

export async function requestDirectoryPermission(
  handle: SyncDirectoryHandle
): Promise<SyncPermissionState> {
  if (typeof handle.requestPermission === 'function') {
    try {
      return await handle.requestPermission({ mode: 'readwrite' });
    } catch {
      return 'denied';
    }
  }
  return 'granted';
}

/**
 * Computes a deterministic 64-bit hex digest (dual-seed FNV-1a) for quick change detection.
 */
export function hashContent(text: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= (c << 3) | (i & 7);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

function sanitizeBaseName(raw: string, fallbackBase: string): string {
  const cleaned = raw
    .replace(/[/\\:*?"<>|\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^\.+|\.+$/g, '')
    .trim()
    .slice(0, 48)
    .replace(/^\.+|\.+$/g, '')
    .trim();
  return cleaned || fallbackBase;
}

function ensureUniqueFilename(
  baseName: string,
  ext: string,
  usedNamesLower: Set<string>
): string {
  const safeBase = sanitizeBaseName(baseName, 'Untitled');
  let candidate = `${safeBase}${ext}`;
  let idx = 2;
  while (usedNamesLower.has(candidate.toLowerCase())) {
    candidate = `${safeBase}-${idx}${ext}`;
    idx++;
  }
  usedNamesLower.add(candidate.toLowerCase());
  return candidate;
}

export function buildSyncFilename(
  doc: WritingDocument,
  usedNamesLower: Set<string>,
  fallbackBase: string
): string {
  const firstLine = doc.content
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l.length > 0);
  const derived = firstLine ? firstLine.replace(/^#+\s*/, '') : '';
  const rawTitle = doc.customTitle?.trim() || derived || fallbackBase;
  return ensureUniqueFilename(rawTitle, '.md', usedNamesLower);
}

function formatConflictStamp(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(
    d.getMinutes()
  )}`;
}

function makeConflictFilename(
  baseFilename: string,
  usedNamesLower: Set<string>,
  lang: Language,
  timestamp: number
): string {
  const dotIdx = baseFilename.lastIndexOf('.');
  const stem = dotIdx > 0 ? baseFilename.slice(0, dotIdx) : baseFilename;
  const tag = lang === 'zh' ? '冲突副本' : 'conflict';
  const base = `${stem} (${tag} ${formatConflictStamp(timestamp)})`;
  return ensureUniqueFilename(base, '.md', usedNamesLower);
}

function loadBaseline(folderName: string): FolderBaseline {
  try {
    const raw = window.localStorage.getItem(BASELINE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FolderBaseline;
      if (parsed && parsed.folderName === folderName && parsed.docs) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return { folderName, docs: {} };
}

function saveBaseline(baseline: FolderBaseline): void {
  try {
    window.localStorage.setItem(BASELINE_STORAGE_KEY, JSON.stringify(baseline));
  } catch {
    // Ignore storage errors
  }
}

async function readFileTextSafe(fileHandle: SyncFileHandle): Promise<{
  text: string;
  lastModified: number;
}> {
  const file = await fileHandle.getFile();
  const text = await file.text();
  return { text, lastModified: file.lastModified || Date.now() };
}

async function writeTextFile(
  dirHandle: SyncDirectoryHandle,
  filename: string,
  content: string
): Promise<void> {
  const fileHandle = await dirHandle.getFileHandle(filename, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(content);
  await writable.close();
}

async function removeEntryIfExists(
  dirHandle: SyncDirectoryHandle,
  filename: string
): Promise<void> {
  try {
    await dirHandle.removeEntry(filename);
  } catch {
    // File may already be absent or evicted
  }
}

function isSyncableTextFilename(name: string): boolean {
  if (!name || name.startsWith('.')) return false;
  const lower = name.toLowerCase();
  if (lower.endsWith('.icloud')) return false;
  return lower.endsWith('.md') || lower.endsWith('.txt');
}

function isUntouchedEmptyDoc(doc: WritingDocument): boolean {
  return doc.content.trim().length === 0 && !doc.customTitle?.trim();
}

function arraysEqual(a?: string[], b?: string[]): boolean {
  const lenA = a?.length ?? 0;
  const lenB = b?.length ?? 0;
  if (lenA !== lenB) return false;
  for (let i = 0; i < lenA; i++) {
    if (a![i] !== b![i]) return false;
  }
  return true;
}

function documentsEqual(a: WritingDocument[], b: WritingDocument[]): boolean {
  if (a.length !== b.length) return false;
  const byId = new Map(b.map((d) => [d.id, d]));
  for (const docA of a) {
    const docB = byId.get(docA.id);
    if (!docB) return false;
    if (
      docA.content !== docB.content ||
      docA.updatedAt !== docB.updatedAt ||
      docA.createdAt !== docB.createdAt ||
      (docA.customTitle ?? '') !== (docB.customTitle ?? '') ||
      (docA.reflection ?? '') !== (docB.reflection ?? '') ||
      (docA.syncFilename ?? '') !== (docB.syncFilename ?? '') ||
      !arraysEqual(docA.tags, docB.tags)
    ) {
      return false;
    }
  }
  return true;
}

function createConflictDoc(
  content: string,
  filename: string,
  now: number,
  sourceDoc?: WritingDocument
): WritingDocument {
  return {
    id: `doc-${now}-${Math.random().toString(36).slice(2, 7)}`,
    content,
    createdAt: now,
    updatedAt: now,
    customTitle: filename.replace(/\.md$/i, ''),
    tags: sourceDoc?.tags ? [...sourceDoc.tags] : undefined,
    reflection: sourceDoc?.reflection,
    syncFilename: filename,
  };
}

export async function syncDocumentsWithFolder(
  handle: SyncDirectoryHandle,
  localDocs: WritingDocument[],
  pendingDeletedIds: string[],
  lang: Language
): Promise<FolderSyncResult> {
  const now = Date.now();
  const fallbackBase = lang === 'zh' ? '未命名随笔' : 'Untitled Piece';
  const baseline = loadBaseline(handle.name);

  let manifest: SyncManifest = { version: 1, updatedAt: now, docs: {} };
  let manifestExisted = false;
  let manifestDirty = false;

  const diskFiles = new Map<
    string,
    { handle: SyncFileHandle; text: string; lastModified: number; hash: string }
  >();
  const usedNamesLower = new Set<string>([MANIFEST_FILENAME.toLowerCase()]);

  let metaFileHandle: SyncFileHandle | null = null;
  for await (const entry of handle.values()) {
    if (entry.kind !== 'file') continue;
    if (entry.name === MANIFEST_FILENAME) {
      metaFileHandle = entry;
      continue;
    }
    if (!isSyncableTextFilename(entry.name)) continue;
    usedNamesLower.add(entry.name.toLowerCase());
    const { text, lastModified } = await readFileTextSafe(entry);
    diskFiles.set(entry.name, {
      handle: entry,
      text,
      lastModified,
      hash: hashContent(text),
    });
  }

  if (metaFileHandle) {
    try {
      const { text } = await readFileTextSafe(metaFileHandle);
      const parsed = JSON.parse(text) as SyncManifest;
      if (parsed && typeof parsed.docs === 'object') {
        manifest = {
          version: 1,
          updatedAt: parsed.updatedAt || now,
          docs: { ...parsed.docs },
        };
        manifestExisted = true;
      }
    } catch {
      // Ignore corrupt manifest and rebuild cleanly from disk + local state
      manifestDirty = true;
    }
  } else {
    manifestDirty = true;
  }

  // Process explicit deletions triggered in this browser
  const pendingDeleteSet = new Set(pendingDeletedIds);
  for (const deletedId of pendingDeleteSet) {
    const metaEntry = manifest.docs[deletedId];
    const baseEntry = baseline.docs[deletedId];
    const targetName = metaEntry?.filename || baseEntry?.filename;
    if (targetName) {
      await removeEntryIfExists(handle, targetName);
      diskFiles.delete(targetName);
      usedNamesLower.delete(targetName.toLowerCase());
    }
    manifest.docs[deletedId] = {
      id: deletedId,
      filename: targetName || `${deletedId}.md`,
      createdAt: metaEntry?.createdAt ?? now,
      updatedAt: now,
      contentHash: metaEntry?.contentHash ?? '',
      deletedAt: now,
    };
    manifestDirty = true;
  }

  const nextDocs: WritingDocument[] = [];
  const nextBaselineDocs: Record<string, FolderBaselineDoc> = {};
  const consumedDiskNames = new Set<string>();
  const localDocIds = new Set(localDocs.map((d) => d.id));

  let conflictsCreated = 0;

  // Reconcile every local document
  for (const localDoc of localDocs) {
    if (pendingDeleteSet.has(localDoc.id)) continue;

    const metaEntry = manifest.docs[localDoc.id];
    const baseEntry = baseline.docs[localDoc.id];

    // Check tombstone from another device
    if (metaEntry?.deletedAt) {
      if (localDoc.updatedAt <= metaEntry.deletedAt) {
        continue;
      }
      // Edited locally after tombstone -> resurrect
    }

    // Match corresponding disk file
    const candidateNames = [
      localDoc.syncFilename,
      metaEntry?.filename,
      baseEntry?.filename,
    ].filter((v): v is string => Boolean(v));

    let matchedName: string | undefined;
    for (const name of candidateNames) {
      if (diskFiles.has(name) && !consumedDiskNames.has(name)) {
        matchedName = name;
        break;
      }
    }

    if (matchedName) {
      consumedDiskNames.add(matchedName);
      const disk = diskFiles.get(matchedName)!;
      const localHash = hashContent(localDoc.content);
      const baseHash = baseEntry?.contentHash;
      const diskUpdatedAt = metaEntry?.updatedAt ?? disk.lastModified;

      let resolvedContent = localDoc.content;
      let resolvedUpdatedAt = Math.max(localDoc.updatedAt, diskUpdatedAt);
      let resolvedTitle = localDoc.customTitle || metaEntry?.customTitle;
      let resolvedTags =
        localDoc.tags && localDoc.tags.length > 0 ? localDoc.tags : metaEntry?.tags;
      let resolvedReflection = localDoc.reflection || metaEntry?.reflection;
      let resolvedHash = localHash;

      if (localHash === disk.hash) {
        if (metaEntry && metaEntry.updatedAt > localDoc.updatedAt) {
          resolvedTitle = metaEntry.customTitle || localDoc.customTitle;
          resolvedTags = metaEntry.tags ?? localDoc.tags;
          resolvedReflection = metaEntry.reflection || localDoc.reflection;
        }
      } else if (baseHash && localHash === baseHash && disk.hash !== baseHash) {
        // Clean pull: only disk changed
        resolvedContent = disk.text;
        resolvedHash = disk.hash;
        resolvedUpdatedAt = diskUpdatedAt;
        resolvedTitle = metaEntry?.customTitle ?? localDoc.customTitle;
        resolvedTags = metaEntry?.tags ?? localDoc.tags;
        resolvedReflection = metaEntry?.reflection ?? localDoc.reflection;
      } else if (baseHash && disk.hash === baseHash && localHash !== baseHash) {
        // Clean push: only local changed
        await writeTextFile(handle, matchedName, localDoc.content);
        resolvedUpdatedAt = localDoc.updatedAt;
      } else {
        // Conflict: both sides modified or first bind with differing content
        const localWins = localDoc.updatedAt >= diskUpdatedAt;
        if (localWins) {
          await writeTextFile(handle, matchedName, localDoc.content);
          resolvedUpdatedAt = localDoc.updatedAt;
          if (disk.text.trim().length > 0) {
            const conflictName = makeConflictFilename(
              matchedName,
              usedNamesLower,
              lang,
              now
            );
            await writeTextFile(handle, conflictName, disk.text);
            const conflictDoc = createConflictDoc(disk.text, conflictName, now);
            nextDocs.push(conflictDoc);
            const cHash = hashContent(conflictDoc.content);
            manifest.docs[conflictDoc.id] = {
              id: conflictDoc.id,
              filename: conflictName,
              createdAt: conflictDoc.createdAt,
              updatedAt: conflictDoc.updatedAt,
              customTitle: conflictDoc.customTitle,
              contentHash: cHash,
            };
            nextBaselineDocs[conflictDoc.id] = {
              filename: conflictName,
              contentHash: cHash,
              updatedAt: conflictDoc.updatedAt,
            };
            conflictsCreated++;
            manifestDirty = true;
          }
        } else {
          resolvedContent = disk.text;
          resolvedHash = disk.hash;
          resolvedUpdatedAt = diskUpdatedAt;
          resolvedTitle = metaEntry?.customTitle ?? localDoc.customTitle;
          resolvedTags = metaEntry?.tags ?? localDoc.tags;
          resolvedReflection = metaEntry?.reflection ?? localDoc.reflection;

          if (localDoc.content.trim().length > 0) {
            const conflictName = makeConflictFilename(
              matchedName,
              usedNamesLower,
              lang,
              now
            );
            await writeTextFile(handle, conflictName, localDoc.content);
            const conflictDoc = createConflictDoc(
              localDoc.content,
              conflictName,
              now,
              localDoc
            );
            nextDocs.push(conflictDoc);
            const cHash = hashContent(conflictDoc.content);
            manifest.docs[conflictDoc.id] = {
              id: conflictDoc.id,
              filename: conflictName,
              createdAt: conflictDoc.createdAt,
              updatedAt: conflictDoc.updatedAt,
              customTitle: conflictDoc.customTitle,
              tags: conflictDoc.tags,
              reflection: conflictDoc.reflection,
              contentHash: cHash,
            };
            nextBaselineDocs[conflictDoc.id] = {
              filename: conflictName,
              contentHash: cHash,
              updatedAt: conflictDoc.updatedAt,
            };
            conflictsCreated++;
            manifestDirty = true;
          }
        }
      }

      const mergedDoc: WritingDocument = {
        ...localDoc,
        content: resolvedContent,
        updatedAt: resolvedUpdatedAt,
        customTitle: resolvedTitle,
        tags: resolvedTags,
        reflection: resolvedReflection,
        syncFilename: matchedName,
      };
      nextDocs.push(mergedDoc);

      if (
        !metaEntry ||
        metaEntry.deletedAt ||
        metaEntry.filename !== matchedName ||
        metaEntry.contentHash !== resolvedHash ||
        metaEntry.updatedAt !== resolvedUpdatedAt ||
        (metaEntry.customTitle ?? '') !== (resolvedTitle ?? '') ||
        (metaEntry.reflection ?? '') !== (resolvedReflection ?? '') ||
        !arraysEqual(metaEntry.tags, resolvedTags)
      ) {
        manifest.docs[localDoc.id] = {
          id: localDoc.id,
          filename: matchedName,
          createdAt: Math.min(localDoc.createdAt, metaEntry?.createdAt ?? localDoc.createdAt),
          updatedAt: resolvedUpdatedAt,
          customTitle: resolvedTitle,
          tags: resolvedTags,
          reflection: resolvedReflection,
          contentHash: resolvedHash,
        };
        manifestDirty = true;
      }

      nextBaselineDocs[localDoc.id] = {
        filename: matchedName,
        contentHash: resolvedHash,
        updatedAt: resolvedUpdatedAt,
      };
    } else {
      // Local-only document (no matching file on disk)
      if (isUntouchedEmptyDoc(localDoc)) {
        nextDocs.push(localDoc);
        continue;
      }

      // Never auto-delete local non-empty doc just because its file isn't on disk
      // (protects against temporary iCloud file eviction) unless tombstone handled above.
      const desiredName =
        localDoc.syncFilename && !usedNamesLower.has(localDoc.syncFilename.toLowerCase())
          ? (() => {
              usedNamesLower.add(localDoc.syncFilename!.toLowerCase());
              return localDoc.syncFilename!;
            })()
          : buildSyncFilename(localDoc, usedNamesLower, fallbackBase);

      await writeTextFile(handle, desiredName, localDoc.content);
      const localHash = hashContent(localDoc.content);

      const updatedLocal: WritingDocument = {
        ...localDoc,
        syncFilename: desiredName,
      };
      nextDocs.push(updatedLocal);

      manifest.docs[localDoc.id] = {
        id: localDoc.id,
        filename: desiredName,
        createdAt: localDoc.createdAt,
        updatedAt: localDoc.updatedAt,
        customTitle: localDoc.customTitle,
        tags: localDoc.tags,
        reflection: localDoc.reflection,
        contentHash: localHash,
      };
      manifestDirty = true;

      nextBaselineDocs[localDoc.id] = {
        filename: desiredName,
        contentHash: localHash,
        updatedAt: localDoc.updatedAt,
      };
    }
  }

  // Reconcile disk-only files (created on another device or added manually to cloud folder)
  const manifestByFilename = new Map<string, SyncManifestEntry>();
  for (const entry of Object.values(manifest.docs)) {
    manifestByFilename.set(entry.filename, entry);
  }

  let pulledRemoteCount = 0;
  for (const [filename, disk] of diskFiles.entries()) {
    if (consumedDiskNames.has(filename)) continue;

    const metaByFile = manifestByFilename.get(filename);
    if (metaByFile?.deletedAt) {
      // File belongs to an active tombstone; clean up stale file if possible
      await removeEntryIfExists(handle, filename);
      continue;
    }

    const docId =
      metaByFile && !localDocIds.has(metaByFile.id)
        ? metaByFile.id
        : `doc-${disk.lastModified || now}-${Math.random().toString(36).slice(2, 7)}`;

    const importedDoc: WritingDocument = {
      id: docId,
      content: disk.text,
      createdAt: metaByFile?.createdAt ?? disk.lastModified ?? now,
      updatedAt:
        metaByFile && metaByFile.contentHash === disk.hash
          ? metaByFile.updatedAt
          : disk.lastModified || now,
      customTitle: metaByFile?.customTitle,
      tags: metaByFile?.tags,
      reflection: metaByFile?.reflection,
      syncFilename: filename,
    };

    nextDocs.push(importedDoc);
    pulledRemoteCount++;

    if (!metaByFile || metaByFile.id !== docId || metaByFile.contentHash !== disk.hash) {
      manifest.docs[docId] = {
        id: docId,
        filename,
        createdAt: importedDoc.createdAt,
        updatedAt: importedDoc.updatedAt,
        customTitle: importedDoc.customTitle,
        tags: importedDoc.tags,
        reflection: importedDoc.reflection,
        contentHash: disk.hash,
      };
      manifestDirty = true;
    }

    nextBaselineDocs[docId] = {
      filename,
      contentHash: disk.hash,
      updatedAt: importedDoc.updatedAt,
    };
  }

  // If browser only had a single untouched empty placeholder and we pulled docs from disk, drop placeholder
  let finalDocs = nextDocs;
  let preferredActiveDocId: string | null = null;
  if (
    localDocs.length === 1 &&
    isUntouchedEmptyDoc(localDocs[0]) &&
    pulledRemoteCount > 0
  ) {
    const withoutPlaceholder = nextDocs.filter((d) => d.id !== localDocs[0].id);
    if (withoutPlaceholder.length > 0) {
      finalDocs = withoutPlaceholder;
      const newest = [...withoutPlaceholder].sort((a, b) => b.updatedAt - a.updatedAt)[0];
      preferredActiveDocId = newest?.id ?? null;
    }
  }

  // Sort most recently updated first for tidy state
  finalDocs.sort((a, b) => b.updatedAt - a.updatedAt);

  // Prune old tombstones (> 30 days)
  for (const [id, entry] of Object.entries(manifest.docs)) {
    if (entry.deletedAt && now - entry.deletedAt > TOMBSTONE_RETENTION_MS) {
      delete manifest.docs[id];
      manifestDirty = true;
    }
  }

  if (manifestDirty || !manifestExisted) {
    manifest.updatedAt = now;
    await writeTextFile(handle, MANIFEST_FILENAME, JSON.stringify(manifest, null, 2));
  }

  saveBaseline({ folderName: handle.name, docs: nextBaselineDocs });

  const syncedCount = finalDocs.filter((d) => Boolean(d.syncFilename)).length;
  const changed = !documentsEqual(localDocs, finalDocs);

  return {
    documents: finalDocs,
    preferredActiveDocId,
    syncedCount,
    conflictsCreated,
    changed,
  };
}

export function serializeBackupJson(documents: WritingDocument[]): string {
  const payload: BackupPayloadV1 = {
    app: 'OnlyType',
    version: 1,
    exportedAt: Date.now(),
    documents,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackupJson(raw: string): WritingDocument[] {
  const parsed = JSON.parse(raw) as Partial<BackupPayloadV1> | WritingDocument[];
  const rawDocs = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.documents)
      ? parsed.documents
      : null;

  if (!rawDocs) {
    throw new Error('Invalid OnlyType backup format');
  }

  const now = Date.now();
  return rawDocs
    .filter((item): item is WritingDocument => Boolean(item && typeof item.content === 'string'))
    .map((doc) => ({
      id: typeof doc.id === 'string' && doc.id ? doc.id : `doc-${now}-${Math.random().toString(36).slice(2, 7)}`,
      content: doc.content,
      createdAt: typeof doc.createdAt === 'number' ? doc.createdAt : now,
      updatedAt: typeof doc.updatedAt === 'number' ? doc.updatedAt : now,
      customTitle: typeof doc.customTitle === 'string' ? doc.customTitle : undefined,
      tags: Array.isArray(doc.tags) ? doc.tags.filter((t): t is string => typeof t === 'string') : undefined,
      reflection: typeof doc.reflection === 'string' ? doc.reflection : undefined,
      syncFilename: typeof doc.syncFilename === 'string' ? doc.syncFilename : undefined,
    }));
}

export function mergeBackupDocuments(
  existing: WritingDocument[],
  incoming: WritingDocument[]
): { documents: WritingDocument[]; added: number; updated: number } {
  const byId = new Map<string, WritingDocument>();
  for (const doc of existing) {
    byId.set(doc.id, doc);
  }

  let added = 0;
  let updated = 0;

  for (const inc of incoming) {
    const prev = byId.get(inc.id);
    if (!prev) {
      byId.set(inc.id, inc);
      added++;
      continue;
    }
    if (inc.updatedAt > prev.updatedAt) {
      byId.set(inc.id, {
        ...prev,
        ...inc,
        syncFilename: inc.syncFilename || prev.syncFilename,
      });
      updated++;
    }
  }

  let merged = Array.from(byId.values());
  if (existing.length === 1 && isUntouchedEmptyDoc(existing[0]) && added > 0) {
    merged = merged.filter((d) => d.id !== existing[0].id);
  }

  merged.sort((a, b) => b.updatedAt - a.updatedAt);
  return { documents: merged, added, updated };
}
