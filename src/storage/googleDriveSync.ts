import type { Language, WritingDocument } from '../types';

export const DEFAULT_GOOGLE_CLIENT_ID =
  (
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ?.VITE_GOOGLE_CLIENT_ID ?? '749703499752-0qibll1oirhso9rsp9tucpq21e2v7p35.apps.googleusercontent.com'
  ).trim();

const CLIENT_ID_STORAGE_KEY = 'onlytype_gdrive_client_id_v1';
const SESSION_STORAGE_KEY = 'onlytype_gdrive_session_v1';
const BASELINE_STORAGE_KEY = 'onlytype_gdrive_baseline_v1';

const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file email profile';
const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
const FOLDER_MIME = 'application/vnd.google-apps.folder';
const ONLYTYPE_FOLDER_NAME = 'OnlyType';
const MANIFEST_FILENAME = '.onlytype-meta.json';
const TOMBSTONE_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

interface GoogleTokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface GoogleTokenClientConfig {
  client_id: string;
  scope: string;
  prompt?: string;
  login_hint?: string;
  callback: (resp: GoogleTokenResponse) => void;
  error_callback?: (err: { type?: string; message?: string }) => void;
}

interface GoogleAccountsNamespace {
  oauth2?: {
    initTokenClient: (config: GoogleTokenClientConfig) => {
      requestAccessToken: (overrideConfig?: { prompt?: string; login_hint?: string }) => void;
    };
    revoke?: (token: string, done?: () => void) => void;
  };
}

function getGoogleAccounts(): GoogleAccountsNamespace | undefined {
  return (window as unknown as { google?: { accounts?: GoogleAccountsNamespace } }).google
    ?.accounts;
}

export class DriveAuthExpiredError extends Error {
  constructor(message = 'Google Drive session expired') {
    super(message);
    this.name = 'DriveAuthExpiredError';
  }
}

export interface GoogleDriveSession {
  accessToken: string;
  expiresAt: number;
  userEmail: string;
  userName: string | null;
  folderId: string;
  folderName: string;
}

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  trashed?: boolean;
}

export interface DriveApiClient {
  listFolderFiles(folderId: string): Promise<DriveFileItem[]>;
  downloadFileText(fileId: string): Promise<string>;
  createFile(
    folderId: string,
    filename: string,
    content: string,
    mimeType: string
  ): Promise<DriveFileItem>;
  updateFile(fileId: string, content: string, mimeType: string): Promise<DriveFileItem>;
  trashFile(fileId: string): Promise<void>;
}

export interface SyncManifestEntry {
  id: string;
  filename: string;
  fileId?: string;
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

interface DriveBaselineDoc {
  filename: string;
  fileId?: string;
  contentHash: string;
  updatedAt: number;
}

interface DriveBaseline {
  userEmail: string;
  folderId: string;
  docs: Record<string, DriveBaselineDoc>;
}

export interface DriveSyncResult {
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

export function loadSavedClientId(): string {
  try {
    const raw = window.localStorage.getItem(CLIENT_ID_STORAGE_KEY);
    if (raw !== null && raw.trim().length > 0) {
      return raw.trim();
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_GOOGLE_CLIENT_ID;
}

export function saveClientId(clientId: string): void {
  const cleaned = clientId.trim();
  try {
    if (cleaned) {
      window.localStorage.setItem(CLIENT_ID_STORAGE_KEY, cleaned);
    } else {
      window.localStorage.removeItem(CLIENT_ID_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadSavedSession(): GoogleDriveSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GoogleDriveSession>;
    if (
      parsed &&
      typeof parsed.userEmail === 'string' &&
      parsed.userEmail &&
      typeof parsed.folderId === 'string' &&
      parsed.folderId
    ) {
      return {
        accessToken: typeof parsed.accessToken === 'string' ? parsed.accessToken : '',
        expiresAt: typeof parsed.expiresAt === 'number' ? parsed.expiresAt : 0,
        userEmail: parsed.userEmail,
        userName: typeof parsed.userName === 'string' ? parsed.userName : null,
        folderId: parsed.folderId,
        folderName:
          typeof parsed.folderName === 'string' && parsed.folderName
            ? parsed.folderName
            : ONLYTYPE_FOLDER_NAME,
      };
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

export function saveSession(session: GoogleDriveSession): void {
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors
  }
}

export function clearSavedSession(): void {
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    window.localStorage.removeItem(BASELINE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

let gisLoadPromise: Promise<void> | null = null;

export function loadGoogleIdentityScript(): Promise<void> {
  if (getGoogleAccounts()?.oauth2?.initTokenClient) {
    return Promise.resolve();
  }
  if (gisLoadPromise) {
    return gisLoadPromise;
  }

  gisLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GIS_SCRIPT_SRC}"]`
    );

    const finishCheck = () => {
      if (getGoogleAccounts()?.oauth2?.initTokenClient) {
        resolve();
      } else {
        gisLoadPromise = null;
        reject(new Error('Google Identity script loaded without oauth2 support.'));
      }
    };

    if (existing) {
      existing.addEventListener('load', finishCheck, { once: true });
      existing.addEventListener(
        'error',
        () => {
          gisLoadPromise = null;
          reject(new Error('Unable to load Google Sign-In script.'));
        },
        { once: true }
      );
      window.setTimeout(() => {
        if (getGoogleAccounts()?.oauth2?.initTokenClient) {
          resolve();
        }
      }, 300);
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = finishCheck;
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error('Unable to reach accounts.google.com.'));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

export async function requestGoogleAccessToken(
  clientId: string,
  options?: { prompt?: '' | 'consent' | 'select_account'; loginHint?: string }
): Promise<{ accessToken: string; expiresAt: number }> {
  await loadGoogleIdentityScript();
  const oauth2 = getGoogleAccounts()?.oauth2;
  if (!oauth2?.initTokenClient) {
    throw new Error('Google OAuth client unavailable.');
  }

  return await new Promise<{ accessToken: string; expiresAt: number }>((resolve, reject) => {
    let settled = false;
    const tokenClient = oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPE,
      prompt: options?.prompt,
      login_hint: options?.loginHint,
      callback: (resp) => {
        if (settled) return;
        settled = true;
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error_description || resp.error || 'Authorization declined.'));
          return;
        }
        const expiresInSec = typeof resp.expires_in === 'number' ? resp.expires_in : 3600;
        resolve({
          accessToken: resp.access_token,
          expiresAt: Date.now() + expiresInSec * 1000,
        });
      },
      error_callback: (err) => {
        if (settled) return;
        settled = true;
        if (err?.type === 'popup_closed') {
          reject(new Error('POPUP_CLOSED'));
          return;
        }
        if (err?.type === 'popup_failed_to_open') {
          reject(new Error('POPUP_BLOCKED'));
          return;
        }
        reject(new Error(err?.message || err?.type || 'Google authorization failed.'));
      },
    });

    tokenClient.requestAccessToken({
      prompt: options?.prompt,
      login_hint: options?.loginHint,
    });
  });
}

export function revokeGoogleToken(accessToken: string): void {
  if (!accessToken) return;
  try {
    getGoogleAccounts()?.oauth2?.revoke?.(accessToken);
  } catch {
    // Ignore revoke errors
  }
}

async function driveFetch(
  url: string,
  accessToken: string,
  init?: RequestInit
): Promise<Response> {
  const headers = new Headers(init?.headers);
  headers.set('Authorization', `Bearer ${accessToken}`);
  const res = await fetch(url, { ...init, headers });
  if (res.status === 401) {
    throw new DriveAuthExpiredError();
  }
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errJson = (await res.json()) as { error?: { message?: string } };
      if (errJson?.error?.message) {
        detail = errJson.error.message;
      }
    } catch {
      // Ignore parse error
    }
    throw new Error(detail);
  }
  return res;
}

export async function fetchGoogleUserInfo(
  accessToken: string
): Promise<{ email: string; name: string | null }> {
  try {
    const res = await driveFetch(
      'https://www.googleapis.com/oauth2/v3/userinfo',
      accessToken
    );
    const data = (await res.json()) as { email?: string; name?: string };
    if (data.email) {
      return { email: data.email, name: data.name ?? null };
    }
  } catch (err) {
    if (err instanceof DriveAuthExpiredError) throw err;
  }

  const aboutRes = await driveFetch(
    `${DRIVE_API_BASE}/about?fields=user(displayName,emailAddress)`,
    accessToken
  );
  const about = (await aboutRes.json()) as {
    user?: { emailAddress?: string; displayName?: string };
  };
  return {
    email: about.user?.emailAddress || 'Google Account',
    name: about.user?.displayName || null,
  };
}

export async function ensureOnlyTypeFolder(
  accessToken: string,
  cachedFolderId?: string | null
): Promise<{ id: string; name: string }> {
  if (cachedFolderId) {
    try {
      const checkRes = await driveFetch(
        `${DRIVE_API_BASE}/files/${encodeURIComponent(cachedFolderId)}?fields=id,name,trashed`,
        accessToken
      );
      const item = (await checkRes.json()) as DriveFileItem;
      if (item.id && !item.trashed) {
        return { id: item.id, name: item.name || ONLYTYPE_FOLDER_NAME };
      }
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) throw err;
      // Cached folder unavailable; locate or create below
    }
  }

  const q = `name = '${ONLYTYPE_FOLDER_NAME}' and mimeType = '${FOLDER_MIME}' and trashed = false`;
  const searchRes = await driveFetch(
    `${DRIVE_API_BASE}/files?q=${encodeURIComponent(
      q
    )}&fields=files(id,name)&orderBy=modifiedTime desc&pageSize=10&spaces=drive`,
    accessToken
  );
  const list = (await searchRes.json()) as { files?: DriveFileItem[] };
  if (list.files && list.files.length > 0) {
    return { id: list.files[0].id, name: list.files[0].name || ONLYTYPE_FOLDER_NAME };
  }

  const createRes = await driveFetch(`${DRIVE_API_BASE}/files?fields=id,name`, accessToken, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: ONLYTYPE_FOLDER_NAME,
      mimeType: FOLDER_MIME,
    }),
  });
  const created = (await createRes.json()) as DriveFileItem;
  return { id: created.id, name: created.name || ONLYTYPE_FOLDER_NAME };
}

export function createFetchDriveClient(accessToken: string): DriveApiClient {
  return {
    async listFolderFiles(folderId: string): Promise<DriveFileItem[]> {
      const q = `'${folderId}' in parents and trashed = false`;
      const files: DriveFileItem[] = [];
      let pageToken: string | undefined;

      do {
        const url =
          `${DRIVE_API_BASE}/files?q=${encodeURIComponent(q)}` +
          `&fields=nextPageToken,files(id,name,mimeType,modifiedTime)` +
          `&pageSize=200` +
          (pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : '');
        const res = await driveFetch(url, accessToken);
        const data = (await res.json()) as {
          files?: DriveFileItem[];
          nextPageToken?: string;
        };
        if (data.files) {
          files.push(...data.files);
        }
        pageToken = data.nextPageToken;
      } while (pageToken);

      return files;
    },

    async downloadFileText(fileId: string): Promise<string> {
      const res = await driveFetch(
        `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?alt=media`,
        accessToken
      );
      return await res.text();
    },

    async createFile(
      folderId: string,
      filename: string,
      content: string,
      mimeType: string
    ): Promise<DriveFileItem> {
      const boundary = `onlytype_${Date.now().toString(36)}_${Math.random()
        .toString(36)
        .slice(2, 8)}`;
      const metadata = JSON.stringify({
        name: filename,
        parents: [folderId],
        mimeType,
      });
      const body =
        `--${boundary}\r\n` +
        `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
        `${metadata}\r\n` +
        `--${boundary}\r\n` +
        `Content-Type: ${mimeType}; charset=UTF-8\r\n\r\n` +
        `${content}\r\n` +
        `--${boundary}--`;

      const res = await driveFetch(
        `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,mimeType,modifiedTime`,
        accessToken,
        {
          method: 'POST',
          headers: {
            'Content-Type': `multipart/related; boundary=${boundary}`,
          },
          body,
        }
      );
      return (await res.json()) as DriveFileItem;
    },

    async updateFile(
      fileId: string,
      content: string,
      mimeType: string
    ): Promise<DriveFileItem> {
      const res = await driveFetch(
        `${DRIVE_UPLOAD_BASE}/files/${encodeURIComponent(
          fileId
        )}?uploadType=media&fields=id,name,mimeType,modifiedTime`,
        accessToken,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': `${mimeType}; charset=UTF-8`,
          },
          body: content,
        }
      );
      return (await res.json()) as DriveFileItem;
    },

    async trashFile(fileId: string): Promise<void> {
      await driveFetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`, accessToken, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trashed: true }),
      });
    },
  };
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

function buildSyncFilename(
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

function loadBaseline(userEmail: string, folderId: string): DriveBaseline {
  try {
    const raw = window.localStorage.getItem(BASELINE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DriveBaseline;
      if (
        parsed &&
        parsed.userEmail === userEmail &&
        parsed.folderId === folderId &&
        parsed.docs
      ) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return { userEmail, folderId, docs: {} };
}

function saveBaseline(baseline: DriveBaseline): void {
  try {
    window.localStorage.setItem(BASELINE_STORAGE_KEY, JSON.stringify(baseline));
  } catch {
    // Ignore storage errors
  }
}

function isSyncableTextFile(item: DriveFileItem): boolean {
  if (!item.name || item.name.startsWith('.')) return false;
  if (item.mimeType?.startsWith('application/vnd.google-apps.')) return false;
  const lower = item.name.toLowerCase();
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
      (docA.driveFileId ?? '') !== (docB.driveFileId ?? '') ||
      !arraysEqual(docA.tags, docB.tags)
    ) {
      return false;
    }
  }
  return true;
}

function parseModifiedMs(modifiedTime?: string, fallback = Date.now()): number {
  if (!modifiedTime) return fallback;
  const ms = Date.parse(modifiedTime);
  return Number.isFinite(ms) ? ms : fallback;
}

function createConflictDoc(
  content: string,
  filename: string,
  fileId: string,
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
    driveFileId: fileId,
  };
}

export async function syncDocumentsWithGoogleDrive(
  accessToken: string,
  folderId: string,
  userEmail: string,
  localDocs: WritingDocument[],
  pendingDeletedIds: string[],
  lang: Language,
  driveClient: DriveApiClient = createFetchDriveClient(accessToken)
): Promise<DriveSyncResult> {
  const now = Date.now();
  const fallbackBase = lang === 'zh' ? '未命名随笔' : 'Untitled Piece';
  const baseline = loadBaseline(userEmail, folderId);

  const remoteItems = await driveClient.listFolderFiles(folderId);
  let metaItem: DriveFileItem | null = null;
  const syncableItems: DriveFileItem[] = [];
  const usedNamesLower = new Set<string>([MANIFEST_FILENAME.toLowerCase()]);

  for (const item of remoteItems) {
    if (item.name === MANIFEST_FILENAME && !metaItem) {
      metaItem = item;
      continue;
    }
    if (isSyncableTextFile(item)) {
      syncableItems.push(item);
      usedNamesLower.add(item.name.toLowerCase());
    }
  }

  let manifest: SyncManifest = { version: 1, updatedAt: now, docs: {} };
  let manifestDirty = false;

  if (metaItem) {
    try {
      const metaText = await driveClient.downloadFileText(metaItem.id);
      const parsed = JSON.parse(metaText) as SyncManifest;
      if (parsed && typeof parsed.docs === 'object') {
        manifest = {
          version: 1,
          updatedAt: parsed.updatedAt || now,
          docs: { ...parsed.docs },
        };
      }
    } catch {
      manifestDirty = true;
    }
  } else {
    manifestDirty = true;
  }

  // Download syncable files in folder
  const driveFilesById = new Map<
    string,
    { item: DriveFileItem; text: string; hash: string; modifiedMs: number }
  >();
  const driveFilesByName = new Map<
    string,
    { item: DriveFileItem; text: string; hash: string; modifiedMs: number }
  >();

  await Promise.all(
    syncableItems.map(async (item) => {
      const text = await driveClient.downloadFileText(item.id);
      const entry = {
        item,
        text,
        hash: hashContent(text),
        modifiedMs: parseModifiedMs(item.modifiedTime, now),
      };
      driveFilesById.set(item.id, entry);
      if (!driveFilesByName.has(item.name)) {
        driveFilesByName.set(item.name, entry);
      }
    })
  );

  // Process explicit deletions triggered locally
  const pendingDeleteSet = new Set(pendingDeletedIds);
  for (const deletedId of pendingDeleteSet) {
    const metaEntry = manifest.docs[deletedId];
    const baseEntry = baseline.docs[deletedId];
    const targetFileId = metaEntry?.fileId || baseEntry?.fileId;
    const targetName = metaEntry?.filename || baseEntry?.filename;

    let resolvedDeleteId = targetFileId;
    if (!resolvedDeleteId && targetName) {
      resolvedDeleteId = driveFilesByName.get(targetName)?.item.id;
    }

    if (resolvedDeleteId && driveFilesById.has(resolvedDeleteId)) {
      await driveClient.trashFile(resolvedDeleteId);
      const removed = driveFilesById.get(resolvedDeleteId)!;
      driveFilesById.delete(resolvedDeleteId);
      driveFilesByName.delete(removed.item.name);
      usedNamesLower.delete(removed.item.name.toLowerCase());
    }

    manifest.docs[deletedId] = {
      id: deletedId,
      filename: targetName || `${deletedId}.md`,
      fileId: resolvedDeleteId,
      createdAt: metaEntry?.createdAt ?? now,
      updatedAt: now,
      contentHash: metaEntry?.contentHash ?? '',
      deletedAt: now,
    };
    manifestDirty = true;
  }

  const nextDocs: WritingDocument[] = [];
  const nextBaselineDocs: Record<string, DriveBaselineDoc> = {};
  const consumedDriveIds = new Set<string>();
  const localDocIds = new Set(localDocs.map((d) => d.id));
  let conflictsCreated = 0;

  for (const localDoc of localDocs) {
    if (pendingDeleteSet.has(localDoc.id)) continue;

    const metaEntry = manifest.docs[localDoc.id];
    const baseEntry = baseline.docs[localDoc.id];

    // Cross-device deletion tombstone check
    if (metaEntry?.deletedAt && localDoc.updatedAt <= metaEntry.deletedAt) {
      continue;
    }

    // Match remote Drive file by fileId first, then filename
    let remote =
      (localDoc.driveFileId && driveFilesById.get(localDoc.driveFileId)) ||
      (metaEntry?.fileId && driveFilesById.get(metaEntry.fileId)) ||
      (baseEntry?.fileId && driveFilesById.get(baseEntry.fileId));

    if (!remote) {
      const candidateNames = [
        localDoc.syncFilename,
        metaEntry?.filename,
        baseEntry?.filename,
      ].filter((v): v is string => Boolean(v));
      for (const name of candidateNames) {
        const hit = driveFilesByName.get(name);
        if (hit && !consumedDriveIds.has(hit.item.id)) {
          remote = hit;
          break;
        }
      }
    }

    if (remote && !consumedDriveIds.has(remote.item.id)) {
      consumedDriveIds.add(remote.item.id);
      const remoteName = remote.item.name;
      const remoteFileId = remote.item.id;
      const localHash = hashContent(localDoc.content);
      const baseHash = baseEntry?.contentHash;
      const remoteUpdatedAt = metaEntry?.updatedAt ?? remote.modifiedMs;

      let resolvedContent = localDoc.content;
      let resolvedUpdatedAt = Math.max(localDoc.updatedAt, remoteUpdatedAt);
      let resolvedTitle = localDoc.customTitle || metaEntry?.customTitle;
      let resolvedTags =
        localDoc.tags && localDoc.tags.length > 0 ? localDoc.tags : metaEntry?.tags;
      let resolvedReflection = localDoc.reflection || metaEntry?.reflection;
      let resolvedHash = localHash;

      if (localHash === remote.hash) {
        if (metaEntry && metaEntry.updatedAt > localDoc.updatedAt) {
          resolvedTitle = metaEntry.customTitle || localDoc.customTitle;
          resolvedTags = metaEntry.tags ?? localDoc.tags;
          resolvedReflection = metaEntry.reflection || localDoc.reflection;
        }
      } else if (baseHash && localHash === baseHash && remote.hash !== baseHash) {
        // Clean pull from Drive
        resolvedContent = remote.text;
        resolvedHash = remote.hash;
        resolvedUpdatedAt = remoteUpdatedAt;
        resolvedTitle = metaEntry?.customTitle ?? localDoc.customTitle;
        resolvedTags = metaEntry?.tags ?? localDoc.tags;
        resolvedReflection = metaEntry?.reflection ?? localDoc.reflection;
      } else if (baseHash && remote.hash === baseHash && localHash !== baseHash) {
        // Clean push to Drive
        await driveClient.updateFile(remoteFileId, localDoc.content, 'text/markdown');
        resolvedUpdatedAt = localDoc.updatedAt;
      } else {
        // Conflict: preserve both copies
        const localWins = localDoc.updatedAt >= remoteUpdatedAt;
        if (localWins) {
          await driveClient.updateFile(remoteFileId, localDoc.content, 'text/markdown');
          resolvedUpdatedAt = localDoc.updatedAt;
          if (remote.text.trim().length > 0) {
            const conflictName = makeConflictFilename(
              remoteName,
              usedNamesLower,
              lang,
              now
            );
            const created = await driveClient.createFile(
              folderId,
              conflictName,
              remote.text,
              'text/markdown'
            );
            const conflictDoc = createConflictDoc(remote.text, conflictName, created.id, now);
            nextDocs.push(conflictDoc);
            const cHash = hashContent(conflictDoc.content);
            manifest.docs[conflictDoc.id] = {
              id: conflictDoc.id,
              filename: conflictName,
              fileId: created.id,
              createdAt: conflictDoc.createdAt,
              updatedAt: conflictDoc.updatedAt,
              customTitle: conflictDoc.customTitle,
              contentHash: cHash,
            };
            nextBaselineDocs[conflictDoc.id] = {
              filename: conflictName,
              fileId: created.id,
              contentHash: cHash,
              updatedAt: conflictDoc.updatedAt,
            };
            conflictsCreated++;
            manifestDirty = true;
          }
        } else {
          resolvedContent = remote.text;
          resolvedHash = remote.hash;
          resolvedUpdatedAt = remoteUpdatedAt;
          resolvedTitle = metaEntry?.customTitle ?? localDoc.customTitle;
          resolvedTags = metaEntry?.tags ?? localDoc.tags;
          resolvedReflection = metaEntry?.reflection ?? localDoc.reflection;

          if (localDoc.content.trim().length > 0) {
            const conflictName = makeConflictFilename(
              remoteName,
              usedNamesLower,
              lang,
              now
            );
            const created = await driveClient.createFile(
              folderId,
              conflictName,
              localDoc.content,
              'text/markdown'
            );
            const conflictDoc = createConflictDoc(
              localDoc.content,
              conflictName,
              created.id,
              now,
              localDoc
            );
            nextDocs.push(conflictDoc);
            const cHash = hashContent(conflictDoc.content);
            manifest.docs[conflictDoc.id] = {
              id: conflictDoc.id,
              filename: conflictName,
              fileId: created.id,
              createdAt: conflictDoc.createdAt,
              updatedAt: conflictDoc.updatedAt,
              customTitle: conflictDoc.customTitle,
              tags: conflictDoc.tags,
              reflection: conflictDoc.reflection,
              contentHash: cHash,
            };
            nextBaselineDocs[conflictDoc.id] = {
              filename: conflictName,
              fileId: created.id,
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
        syncFilename: remoteName,
        driveFileId: remoteFileId,
      };
      nextDocs.push(mergedDoc);

      if (
        !metaEntry ||
        metaEntry.deletedAt ||
        metaEntry.fileId !== remoteFileId ||
        metaEntry.filename !== remoteName ||
        metaEntry.contentHash !== resolvedHash ||
        metaEntry.updatedAt !== resolvedUpdatedAt ||
        (metaEntry.customTitle ?? '') !== (resolvedTitle ?? '') ||
        (metaEntry.reflection ?? '') !== (resolvedReflection ?? '') ||
        !arraysEqual(metaEntry.tags, resolvedTags)
      ) {
        manifest.docs[localDoc.id] = {
          id: localDoc.id,
          filename: remoteName,
          fileId: remoteFileId,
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
        filename: remoteName,
        fileId: remoteFileId,
        contentHash: resolvedHash,
        updatedAt: resolvedUpdatedAt,
      };
    } else {
      // Local-only document
      if (isUntouchedEmptyDoc(localDoc)) {
        nextDocs.push(localDoc);
        continue;
      }

      const desiredName =
        localDoc.syncFilename && !usedNamesLower.has(localDoc.syncFilename.toLowerCase())
          ? (() => {
              usedNamesLower.add(localDoc.syncFilename!.toLowerCase());
              return localDoc.syncFilename!;
            })()
          : buildSyncFilename(localDoc, usedNamesLower, fallbackBase);

      const created = await driveClient.createFile(
        folderId,
        desiredName,
        localDoc.content,
        'text/markdown'
      );
      const localHash = hashContent(localDoc.content);

      const updatedLocal: WritingDocument = {
        ...localDoc,
        syncFilename: created.name || desiredName,
        driveFileId: created.id,
      };
      nextDocs.push(updatedLocal);

      manifest.docs[localDoc.id] = {
        id: localDoc.id,
        filename: updatedLocal.syncFilename!,
        fileId: created.id,
        createdAt: localDoc.createdAt,
        updatedAt: localDoc.updatedAt,
        customTitle: localDoc.customTitle,
        tags: localDoc.tags,
        reflection: localDoc.reflection,
        contentHash: localHash,
      };
      manifestDirty = true;

      nextBaselineDocs[localDoc.id] = {
        filename: updatedLocal.syncFilename!,
        fileId: created.id,
        contentHash: localHash,
        updatedAt: localDoc.updatedAt,
      };
    }
  }

  // Reconcile remote-only Drive files
  const manifestByFileId = new Map<string, SyncManifestEntry>();
  const manifestByFilename = new Map<string, SyncManifestEntry>();
  for (const entry of Object.values(manifest.docs)) {
    if (entry.fileId) manifestByFileId.set(entry.fileId, entry);
    manifestByFilename.set(entry.filename, entry);
  }

  let pulledRemoteCount = 0;
  for (const [fileId, remote] of driveFilesById.entries()) {
    if (consumedDriveIds.has(fileId)) continue;

    const metaEntry =
      manifestByFileId.get(fileId) ?? manifestByFilename.get(remote.item.name);
    if (metaEntry?.deletedAt) {
      await driveClient.trashFile(fileId);
      continue;
    }

    const docId =
      metaEntry && !localDocIds.has(metaEntry.id)
        ? metaEntry.id
        : `doc-${remote.modifiedMs || now}-${Math.random().toString(36).slice(2, 7)}`;

    const importedDoc: WritingDocument = {
      id: docId,
      content: remote.text,
      createdAt: metaEntry?.createdAt ?? remote.modifiedMs ?? now,
      updatedAt:
        metaEntry && metaEntry.contentHash === remote.hash
          ? metaEntry.updatedAt
          : remote.modifiedMs || now,
      customTitle: metaEntry?.customTitle,
      tags: metaEntry?.tags,
      reflection: metaEntry?.reflection,
      syncFilename: remote.item.name,
      driveFileId: fileId,
    };

    nextDocs.push(importedDoc);
    pulledRemoteCount++;

    if (
      !metaEntry ||
      metaEntry.id !== docId ||
      metaEntry.fileId !== fileId ||
      metaEntry.contentHash !== remote.hash
    ) {
      manifest.docs[docId] = {
        id: docId,
        filename: remote.item.name,
        fileId,
        createdAt: importedDoc.createdAt,
        updatedAt: importedDoc.updatedAt,
        customTitle: importedDoc.customTitle,
        tags: importedDoc.tags,
        reflection: importedDoc.reflection,
        contentHash: remote.hash,
      };
      manifestDirty = true;
    }

    nextBaselineDocs[docId] = {
      filename: remote.item.name,
      fileId,
      contentHash: remote.hash,
      updatedAt: importedDoc.updatedAt,
    };
  }

  // Drop untouched empty placeholder if remote docs were pulled
  let finalDocs = nextDocs;
  let preferredActiveDocId: string | null = null;
  if (localDocs.length === 1 && isUntouchedEmptyDoc(localDocs[0]) && pulledRemoteCount > 0) {
    const withoutPlaceholder = nextDocs.filter((d) => d.id !== localDocs[0].id);
    if (withoutPlaceholder.length > 0) {
      finalDocs = withoutPlaceholder;
      const newest = [...withoutPlaceholder].sort((a, b) => b.updatedAt - a.updatedAt)[0];
      preferredActiveDocId = newest?.id ?? null;
    }
  }

  finalDocs.sort((a, b) => b.updatedAt - a.updatedAt);

  // Prune old tombstones (> 30 days)
  for (const [id, entry] of Object.entries(manifest.docs)) {
    if (entry.deletedAt && now - entry.deletedAt > TOMBSTONE_RETENTION_MS) {
      delete manifest.docs[id];
      manifestDirty = true;
    }
  }

  if (manifestDirty || !metaItem) {
    manifest.updatedAt = now;
    const manifestJson = JSON.stringify(manifest, null, 2);
    if (metaItem) {
      await driveClient.updateFile(metaItem.id, manifestJson, 'application/json');
    } else {
      await driveClient.createFile(folderId, MANIFEST_FILENAME, manifestJson, 'application/json');
    }
  }

  saveBaseline({ userEmail, folderId, docs: nextBaselineDocs });

  const syncedCount = finalDocs.filter((d) => Boolean(d.driveFileId)).length;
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
      id:
        typeof doc.id === 'string' && doc.id
          ? doc.id
          : `doc-${now}-${Math.random().toString(36).slice(2, 7)}`,
      content: doc.content,
      createdAt: typeof doc.createdAt === 'number' ? doc.createdAt : now,
      updatedAt: typeof doc.updatedAt === 'number' ? doc.updatedAt : now,
      customTitle: typeof doc.customTitle === 'string' ? doc.customTitle : undefined,
      tags: Array.isArray(doc.tags)
        ? doc.tags.filter((t): t is string => typeof t === 'string')
        : undefined,
      reflection: typeof doc.reflection === 'string' ? doc.reflection : undefined,
      syncFilename: typeof doc.syncFilename === 'string' ? doc.syncFilename : undefined,
      driveFileId: typeof doc.driveFileId === 'string' ? doc.driveFileId : undefined,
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
        driveFileId: inc.driveFileId || prev.driveFileId,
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
