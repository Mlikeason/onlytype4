import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import {
  clearSavedDirectoryHandle,
  hashContent,
  isFolderSyncSupported,
  loadSavedDirectoryHandle,
  pickSyncDirectory,
  queryDirectoryPermission,
  requestDirectoryPermission,
  saveDirectoryHandle,
  syncDocumentsWithFolder,
  type SyncDirectoryHandle,
} from '../storage/folderSync';
import type { FolderSyncState, Language, WritingDocument } from '../types';

interface UseFolderSyncOptions {
  documents: WritingDocument[];
  setDocuments: (val: WritingDocument[] | ((prev: WritingDocument[]) => WritingDocument[])) => void;
  setActiveDocId: (val: string | ((prev: string) => string)) => void;
  lang: Language;
  lastTypedAtRef: MutableRefObject<number>;
}

const PENDING_DELETES_KEY = 'onlytype_pending_folder_deletes_v1';

function computeDocsSignature(docs: WritingDocument[]): string {
  const parts = docs.map(
    (d) =>
      `${d.id}:${d.updatedAt}:${hashContent(d.content)}:${d.customTitle ?? ''}:${
        d.syncFilename ?? ''
      }:${(d.tags ?? []).join(',')}:${d.reflection ?? ''}`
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

function formatSyncError(err: unknown, lang: Language): string {
  if (err instanceof DOMException && err.name === 'NotAllowedError') {
    return lang === 'zh'
      ? '文件夹写入权限已过期，请点击恢复权限。'
      : 'Folder write permission expired. Please restore access.';
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return lang === 'zh' ? '同步时发生未知错误。' : 'Unexpected folder sync error.';
}

export function useFolderSync({
  documents,
  setDocuments,
  setActiveDocId,
  lang,
  lastTypedAtRef,
}: UseFolderSyncOptions) {
  const supported = isFolderSyncSupported();

  const [syncState, setSyncState] = useState<FolderSyncState>(() => ({
    status: supported ? 'disconnected' : 'unsupported',
    folderName: null,
    lastSyncedAt: null,
    syncedCount: 0,
    error: null,
    conflictNotice: null,
  }));

  const documentsRef = useRef<WritingDocument[]>(documents);
  documentsRef.current = documents;

  const langRef = useRef<Language>(lang);
  langRef.current = lang;

  const handleRef = useRef<SyncDirectoryHandle | null>(null);
  const syncInFlightRef = useRef(false);
  const syncQueuedRef = useRef(false);
  const pendingDeletedIdsRef = useRef<string[]>(loadPendingDeletes());
  const lastSyncedDocsHashRef = useRef<string>('');
  const lastFocusSyncAtRef = useRef<number>(0);

  const runSync = useCallback(
    async (explicitHandle?: SyncDirectoryHandle): Promise<void> => {
      const activeHandle = explicitHandle ?? handleRef.current;
      if (!activeHandle) return;

      if (syncInFlightRef.current) {
        syncQueuedRef.current = true;
        return;
      }

      syncInFlightRef.current = true;
      setSyncState((prev) => ({
        ...prev,
        status: 'syncing',
        folderName: activeHandle.name,
        error: null,
      }));

      try {
        const perm = await queryDirectoryPermission(activeHandle);
        if (perm !== 'granted') {
          setSyncState((prev) => ({
            ...prev,
            status: 'needs-permission',
            folderName: activeHandle.name,
            error: null,
          }));
          return;
        }

        const currentDocs = documentsRef.current;
        const pendingIds = [...pendingDeletedIdsRef.current];
        const result = await syncDocumentsWithFolder(
          activeHandle,
          currentDocs,
          pendingIds,
          langRef.current
        );

        // Clear processed deletes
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
              : `Saved ${result.conflictsCreated} conflict copy${
                  result.conflictsCreated > 1 ? 'ies' : ''
                } so no edits were lost.`
            : null;

        setSyncState((prev) => ({
          status: 'connected',
          folderName: activeHandle.name,
          lastSyncedAt: Date.now(),
          syncedCount: result.syncedCount,
          error: null,
          conflictNotice: conflictNotice ?? prev.conflictNotice,
        }));
      } catch (err) {
        const isPermErr =
          err instanceof DOMException &&
          (err.name === 'NotAllowedError' || err.name === 'SecurityError');
        setSyncState((prev) => ({
          ...prev,
          status: isPermErr ? 'needs-permission' : 'error',
          folderName: activeHandle.name,
          error: isPermErr ? null : formatSyncError(err, langRef.current),
        }));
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

  // Restore saved folder handle on mount
  useEffect(() => {
    if (!supported) {
      setSyncState((prev) => ({ ...prev, status: 'unsupported' }));
      return;
    }

    let cancelled = false;
    void (async () => {
      const saved = await loadSavedDirectoryHandle();
      if (cancelled || !saved) return;

      handleRef.current = saved;
      const perm = await queryDirectoryPermission(saved);
      if (cancelled) return;

      if (perm === 'granted') {
        setSyncState((prev) => ({
          ...prev,
          status: 'connected',
          folderName: saved.name,
          error: null,
        }));
        await runSync(saved);
      } else {
        setSyncState((prev) => ({
          ...prev,
          status: 'needs-permission',
          folderName: saved.name,
          error: null,
        }));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [runSync, supported]);

  // Debounced auto-sync when local documents change
  useEffect(() => {
    if (syncState.status !== 'connected' || !handleRef.current) return;

    const currentSig = computeDocsSignature(documents);
    if (
      currentSig === lastSyncedDocsHashRef.current &&
      pendingDeletedIdsRef.current.length === 0
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      void runSync();
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [documents, runSync, syncState.status]);

  // Focus, visibility, and gentle background poll while connected
  useEffect(() => {
    if (syncState.status !== 'connected') return;

    const triggerFocusSync = () => {
      const now = Date.now();
      if (now - lastFocusSyncAtRef.current < 3000) return;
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
    }, 20000);

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(interval);
    };
  }, [lastTypedAtRef, runSync, syncState.status]);

  const connectFolder = useCallback(async () => {
    if (!supported) return;
    try {
      const picked = await pickSyncDirectory();
      const perm = await requestDirectoryPermission(picked);
      if (perm !== 'granted') {
        handleRef.current = picked;
        await saveDirectoryHandle(picked);
        setSyncState((prev) => ({
          ...prev,
          status: 'needs-permission',
          folderName: picked.name,
          error: null,
        }));
        return;
      }

      handleRef.current = picked;
      await saveDirectoryHandle(picked);
      lastSyncedDocsHashRef.current = '';
      await runSync(picked);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setSyncState((prev) => ({
        ...prev,
        status: 'error',
        error: formatSyncError(err, langRef.current),
      }));
    }
  }, [runSync, supported]);

  const reconnectFolder = useCallback(async () => {
    const saved = handleRef.current ?? (await loadSavedDirectoryHandle());
    if (!saved) {
      await connectFolder();
      return;
    }

    handleRef.current = saved;
    const perm = await requestDirectoryPermission(saved);
    if (perm === 'granted') {
      lastSyncedDocsHashRef.current = '';
      await runSync(saved);
    } else {
      setSyncState((prev) => ({
        ...prev,
        status: 'needs-permission',
        folderName: saved.name,
        error:
          langRef.current === 'zh'
            ? '未获得文件夹读写权限，请重新授权。'
            : 'Folder write permission was not granted.',
      }));
    }
  }, [connectFolder, runSync]);

  const syncNow = useCallback(async () => {
    if (!handleRef.current) return;
    await runSync(handleRef.current);
  }, [runSync]);

  const disconnectFolder = useCallback(async () => {
    handleRef.current = null;
    lastSyncedDocsHashRef.current = '';
    pendingDeletedIdsRef.current = [];
    savePendingDeletes([]);
    await clearSavedDirectoryHandle();
    setSyncState({
      status: supported ? 'disconnected' : 'unsupported',
      folderName: null,
      lastSyncedAt: null,
      syncedCount: 0,
      error: null,
      conflictNotice: null,
    });
  }, [supported]);

  const markDocDeleted = useCallback((docId: string) => {
    if (!pendingDeletedIdsRef.current.includes(docId)) {
      pendingDeletedIdsRef.current = [...pendingDeletedIdsRef.current, docId];
      savePendingDeletes(pendingDeletedIdsRef.current);
    }
  }, []);

  const clearNotices = useCallback(() => {
    setSyncState((prev) => ({
      ...prev,
      error: null,
      conflictNotice: null,
    }));
  }, []);

  return {
    syncState,
    connectFolder,
    reconnectFolder,
    syncNow,
    disconnectFolder,
    markDocDeleted,
    clearNotices,
  };
}
