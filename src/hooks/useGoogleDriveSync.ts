import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import {
  clearSavedSession,
  DriveAuthExpiredError,
  ensureOnlyTypeFolder,
  fetchGoogleUserInfo,
  hashContent,
  loadSavedClientId,
  loadSavedSession,
  requestGoogleAccessToken,
  revokeGoogleToken,
  saveClientId,
  saveSession,
  syncDocumentsWithGoogleDrive,
  type GoogleDriveSession,
} from '../storage/googleDriveSync';
import type { CloudSyncState, Language, WritingDocument } from '../types';

interface UseGoogleDriveSyncOptions {
  documents: WritingDocument[];
  setDocuments: (val: WritingDocument[] | ((prev: WritingDocument[]) => WritingDocument[])) => void;
  setActiveDocId: (val: string | ((prev: string) => string)) => void;
  lang: Language;
  lastTypedAtRef: MutableRefObject<number>;
}

const PENDING_DELETES_KEY = 'onlytype_pending_gdrive_deletes_v1';

function computeDocsSignature(docs: WritingDocument[]): string {
  const parts = docs.map(
    (d) =>
      `${d.id}:${d.updatedAt}:${hashContent(d.content)}:${d.customTitle ?? ''}:${
        d.syncFilename ?? ''
      }:${d.driveFileId ?? ''}:${(d.tags ?? []).join(',')}:${d.reflection ?? ''}`
  );
  return hashContent(parts.join('|'));
}

function loadPendingDeletes(): string[] {
  try {
    const raw = window.localStorage.getItem(PENDING_DELETES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((x): x is string => typeof x === 'string');
      }
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

function savePendingDeletes(ids: string[]): void {
  try {
    if (ids.length === 0) {
      window.localStorage.removeItem(PENDING_DELETES_KEY);
    } else {
      window.localStorage.setItem(PENDING_DELETES_KEY, JSON.stringify(ids));
    }
  } catch {
    // Ignore storage errors
  }
}

function formatDriveError(err: unknown, lang: Language): string {
  if (err instanceof Error) {
    if (err.message === 'POPUP_BLOCKED') {
      return lang === 'zh'
        ? 'Google 登录弹窗被浏览器拦截，请允许弹窗后重试。'
        : 'Google sign-in popup was blocked by the browser. Please allow popups and retry.';
    }
    if (err.message) {
      return err.message;
    }
  }
  return lang === 'zh' ? '同步 Google Drive 时发生错误。' : 'Unexpected Google Drive sync error.';
}

export function useGoogleDriveSync({
  documents,
  setDocuments,
  setActiveDocId,
  lang,
  lastTypedAtRef,
}: UseGoogleDriveSyncOptions) {
  const initialClientId = loadSavedClientId();
  const initialSession = loadSavedSession();
  const hasValidToken = Boolean(
    initialSession?.accessToken &&
      initialSession.expiresAt > Date.now() + 60_000 &&
      initialSession.userEmail &&
      initialSession.folderId
  );

  const [syncState, setSyncState] = useState<CloudSyncState>(() => ({
    status: hasValidToken
      ? 'connected'
      : initialSession?.userEmail
        ? 'needs-reauth'
        : 'disconnected',
    clientId: initialClientId,
    userEmail: initialSession?.userEmail ?? null,
    userName: initialSession?.userName ?? null,
    folderId: initialSession?.folderId ?? null,
    folderName: initialSession?.folderName ?? 'OnlyType',
    lastSyncedAt: null,
    syncedCount: documents.filter((d) => Boolean(d.driveFileId)).length,
    error: null,
    conflictNotice: null,
  }));

  const documentsRef = useRef<WritingDocument[]>(documents);
  documentsRef.current = documents;

  const langRef = useRef<Language>(lang);
  langRef.current = lang;

  const sessionRef = useRef<GoogleDriveSession | null>(initialSession);
  const clientIdRef = useRef<string>(initialClientId);
  const syncInFlightRef = useRef(false);
  const syncQueuedRef = useRef(false);
  const pendingDeletedIdsRef = useRef<string[]>(loadPendingDeletes());
  const lastSyncedDocsHashRef = useRef<string>('');
  const lastFocusSyncAtRef = useRef<number>(0);

  const runSync = useCallback(
    async (explicitSession?: GoogleDriveSession): Promise<void> => {
      const activeSession = explicitSession ?? sessionRef.current;
      if (!activeSession || !activeSession.accessToken || !activeSession.folderId) {
        return;
      }

      if (activeSession.expiresAt <= Date.now() + 30_000) {
        setSyncState((prev) => ({
          ...prev,
          status: 'needs-reauth',
          error: null,
        }));
        return;
      }

      if (syncInFlightRef.current) {
        syncQueuedRef.current = true;
        return;
      }

      syncInFlightRef.current = true;
      setSyncState((prev) => ({
        ...prev,
        status: 'syncing',
        error: null,
      }));

      try {
        const currentDocs = documentsRef.current;
        const pendingIds = [...pendingDeletedIdsRef.current];
        const result = await syncDocumentsWithGoogleDrive(
          activeSession.accessToken,
          activeSession.folderId,
          activeSession.userEmail,
          currentDocs,
          pendingIds,
          langRef.current
        );

        if (pendingIds.length > 0) {
          const processed = new Set(pendingIds);
          pendingDeletedIdsRef.current = pendingDeletedIdsRef.current.filter(
            (id) => !processed.has(id)
          );
          savePendingDeletes(pendingDeletedIdsRef.current);
        }

        const nextSig = computeDocsSignature(result.documents);
        lastSyncedDocsHashRef.current = nextSig;

        if (result.changed) {
          documentsRef.current = result.documents;
          setDocuments(result.documents);
        }

        if (result.preferredActiveDocId) {
          setActiveDocId(result.preferredActiveDocId);
        }

        const conflictNotice =
          result.conflictsCreated > 0
            ? langRef.current === 'zh'
              ? `检测到双端同时修改，已额外保留 ${result.conflictsCreated} 份冲突副本，正文零丢失。`
              : `Saved ${result.conflictsCreated} conflict cop${
                  result.conflictsCreated > 1 ? 'ies' : 'y'
                } so no edits were lost.`
            : null;

        setSyncState((prev) => ({
          ...prev,
          status: 'connected',
          userEmail: activeSession.userEmail,
          userName: activeSession.userName,
          folderId: activeSession.folderId,
          folderName: activeSession.folderName,
          lastSyncedAt: Date.now(),
          syncedCount: result.syncedCount,
          error: null,
          conflictNotice: conflictNotice ?? prev.conflictNotice,
        }));
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          const expiredSession: GoogleDriveSession = {
            ...activeSession,
            accessToken: '',
            expiresAt: 0,
          };
          sessionRef.current = expiredSession;
          saveSession(expiredSession);
          setSyncState((prev) => ({
            ...prev,
            status: 'needs-reauth',
            error: null,
          }));
        } else {
          setSyncState((prev) => ({
            ...prev,
            status: 'error',
            error: formatDriveError(err, langRef.current),
          }));
        }
      } finally {
        syncInFlightRef.current = false;
        if (syncQueuedRef.current) {
          syncQueuedRef.current = false;
          void runSync();
        }
      }
    },
    [setActiveDocId, setDocuments]
  );

  // Initial sync if valid session restored on mount
  useEffect(() => {
    if (hasValidToken && initialSession) {
      void runSync(initialSession);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced auto-sync when local documents change
  useEffect(() => {
    if (syncState.status !== 'connected' || !sessionRef.current?.accessToken) return;

    const currentSig = computeDocsSignature(documents);
    if (
      currentSig === lastSyncedDocsHashRef.current &&
      pendingDeletedIdsRef.current.length === 0
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      void runSync();
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [documents, runSync, syncState.status]);

  // Focus, visibility, and gentle background poll while connected
  useEffect(() => {
    if (syncState.status !== 'connected') return;

    const triggerFocusSync = () => {
      const now = Date.now();
      if (now - lastFocusSyncAtRef.current < 5000) return;
      lastFocusSyncAtRef.current = now;
      void runSync();
    };

    const onFocus = () => {
      triggerFocusSync();
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        triggerFocusSync();
      }
    };

    const interval = window.setInterval(() => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastTypedAtRef.current > 2500
      ) {
        void runSync();
      }
    }, 30000);

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(interval);
    };
  }, [lastTypedAtRef, runSync, syncState.status]);

  const updateClientId = useCallback((nextId: string) => {
    const cleaned = nextId.trim();
    clientIdRef.current = cleaned;
    saveClientId(cleaned);
    setSyncState((prev) => ({
      ...prev,
      clientId: cleaned,
      error: null,
    }));
  }, []);

  const connectGoogleDrive = useCallback(
    async (overrideClientId?: string) => {
      const cid = (overrideClientId ?? clientIdRef.current).trim();
      if (!cid) {
        setSyncState((prev) => ({
          ...prev,
          status: 'disconnected',
          error:
            langRef.current === 'zh'
              ? '请先填写 Google OAuth Client ID。'
              : 'Please enter your Google OAuth Client ID first.',
        }));
        return;
      }

      if (cid !== clientIdRef.current) {
        clientIdRef.current = cid;
        saveClientId(cid);
      }

      const prevStatus = sessionRef.current?.userEmail ? 'needs-reauth' : 'disconnected';
      setSyncState((prev) => ({
        ...prev,
        clientId: cid,
        status: 'connecting',
        error: null,
      }));

      try {
        const { accessToken, expiresAt } = await requestGoogleAccessToken(cid, {
          prompt: 'select_account',
        });
        const [userInfo, folder] = await Promise.all([
          fetchGoogleUserInfo(accessToken),
          ensureOnlyTypeFolder(accessToken, sessionRef.current?.folderId),
        ]);

        const nextSession: GoogleDriveSession = {
          accessToken,
          expiresAt,
          userEmail: userInfo.email,
          userName: userInfo.name,
          folderId: folder.id,
          folderName: folder.name,
        };
        sessionRef.current = nextSession;
        saveSession(nextSession);
        lastSyncedDocsHashRef.current = '';

        setSyncState((prev) => ({
          ...prev,
          status: 'connected',
          clientId: cid,
          userEmail: nextSession.userEmail,
          userName: nextSession.userName,
          folderId: nextSession.folderId,
          folderName: nextSession.folderName,
          error: null,
        }));

        await runSync(nextSession);
      } catch (err) {
        if (err instanceof Error && err.message === 'POPUP_CLOSED') {
          setSyncState((prev) => ({
            ...prev,
            status: prevStatus,
            error: null,
          }));
          return;
        }
        setSyncState((prev) => ({
          ...prev,
          status: 'error',
          error: formatDriveError(err, langRef.current),
        }));
      }
    },
    [runSync]
  );

  const reconnectGoogleDrive = useCallback(async () => {
    const cid = clientIdRef.current.trim();
    const existing = sessionRef.current;
    if (!cid || !existing) {
      await connectGoogleDrive();
      return;
    }

    setSyncState((prev) => ({
      ...prev,
      status: 'connecting',
      error: null,
    }));

    try {
      const { accessToken, expiresAt } = await requestGoogleAccessToken(cid, {
        prompt: '',
        loginHint: existing.userEmail,
      });
      const folder = await ensureOnlyTypeFolder(accessToken, existing.folderId);
      const nextSession: GoogleDriveSession = {
        ...existing,
        accessToken,
        expiresAt,
        folderId: folder.id,
        folderName: folder.name,
      };
      sessionRef.current = nextSession;
      saveSession(nextSession);
      lastSyncedDocsHashRef.current = '';
      await runSync(nextSession);
    } catch (err) {
      if (err instanceof Error && err.message === 'POPUP_CLOSED') {
        setSyncState((prev) => ({
          ...prev,
          status: 'needs-reauth',
          error: null,
        }));
        return;
      }
      setSyncState((prev) => ({
        ...prev,
        status: 'needs-reauth',
        error: formatDriveError(err, langRef.current),
      }));
    }
  }, [connectGoogleDrive, runSync]);

  const syncNow = useCallback(async () => {
    const active = sessionRef.current;
    if (!active) return;
    if (!active.accessToken || active.expiresAt <= Date.now() + 30_000) {
      await reconnectGoogleDrive();
      return;
    }
    await runSync(active);
  }, [reconnectGoogleDrive, runSync]);

  const disconnectGoogleDrive = useCallback(() => {
    if (sessionRef.current?.accessToken) {
      revokeGoogleToken(sessionRef.current.accessToken);
    }
    sessionRef.current = null;
    lastSyncedDocsHashRef.current = '';
    pendingDeletedIdsRef.current = [];
    savePendingDeletes([]);
    clearSavedSession();
    setSyncState((prev) => ({
      status: 'disconnected',
      clientId: prev.clientId,
      userEmail: null,
      userName: null,
      folderId: null,
      folderName: 'OnlyType',
      lastSyncedAt: null,
      syncedCount: 0,
      error: null,
      conflictNotice: null,
    }));
  }, []);

  const markDocDeleted = useCallback((docId: string) => {
    if (!pendingDeletedIdsRef.current.includes(docId)) {
      pendingDeletedIdsRef.current = [...pendingDeletedIdsRef.current, docId];
      savePendingDeletes(pendingDeletedIdsRef.current);
    }
  }, []);

  return {
    syncState,
    setClientId: updateClientId,
    connectGoogleDrive,
    reconnectGoogleDrive,
    syncNow,
    disconnectGoogleDrive,
    markDocDeleted,
  };
}
