import React, { useRef, useState } from 'react';
import { formatRelativeTime, STRINGS } from '../i18n';
import type { FolderSyncState, Language } from '../types';
import { IconFolder, IconRefresh } from './Icons';

interface FolderSyncPopoverProps {
  lang: Language;
  syncState: FolderSyncState;
  onConnectFolder: () => void;
  onReconnectFolder: () => void;
  onSyncNow: () => void;
  onDisconnectFolder: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => string | null | Promise<string | null>;
}

export const FolderSyncPopover: React.FC<FolderSyncPopoverProps> = ({
  lang,
  syncState,
  onConnectFolder,
  onReconnectFolder,
  onSyncNow,
  onDisconnectFolder,
  onExportBackup,
  onImportBackup,
}) => {
  const s = STRINGS[lang].sync;
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);

  const statusText = s.statuses[syncState.status];
  const isBusy = syncState.status === 'syncing';

  const pillClass =
    syncState.status === 'connected'
      ? 'is-connected'
      : syncState.status === 'needs-permission' || syncState.status === 'error'
        ? 'is-warning'
        : '';

  return (
    <div className="popover-section sync-panel">
      <div className="popover-header">
        <span className="popover-title">{s.title}</span>
        <span className={`sync-status-pill ${pillClass}`}>{statusText}</span>
      </div>

      {syncState.status === 'disconnected' && (
        <>
          <p className="companion-hint">{s.disconnectedHint}</p>
          <div className="sync-actions">
            <button
              type="button"
              className="companion-action-btn"
              onClick={onConnectFolder}
            >
              <IconFolder size={14} />
              <span>{s.chooseFolderBtn}</span>
            </button>
          </div>
        </>
      )}

      {syncState.status === 'needs-permission' && (
        <>
          <div className="sync-folder-card">
            <div className="sync-folder-card__name">
              <IconFolder size={14} />
              <span>{syncState.folderName ?? 'OnlyType'}</span>
            </div>
            <div className="sync-folder-card__meta">{s.needsPermissionHint}</div>
          </div>
          <div className="sync-actions">
            <button
              type="button"
              className="companion-action-btn"
              onClick={onReconnectFolder}
            >
              <span>{s.restorePermissionBtn}</span>
            </button>
            <div className="sync-secondary-row">
              <button
                type="button"
                className="sync-text-btn"
                onClick={onConnectFolder}
              >
                {s.changeFolderBtn}
              </button>
              <button
                type="button"
                className="sync-text-btn"
                onClick={onDisconnectFolder}
              >
                {s.disconnectBtn}
              </button>
            </div>
          </div>
        </>
      )}

      {(syncState.status === 'connected' ||
        syncState.status === 'syncing' ||
        syncState.status === 'error') && (
        <>
          <div className="sync-folder-card">
            <div className="sync-folder-card__name">
              <IconFolder size={14} />
              <span>{syncState.folderName ?? 'OnlyType'}</span>
            </div>
            <div className="sync-folder-card__meta">
              {s.syncedCount(syncState.syncedCount)} ·{' '}
              {syncState.lastSyncedAt
                ? `${s.lastSyncedLabel}${formatRelativeTime(syncState.lastSyncedAt, lang)}`
                : s.neverSynced}
            </div>
          </div>

          {syncState.error && <p className="sync-notice is-error">{syncState.error}</p>}
          {syncState.conflictNotice && (
            <p className="sync-notice">{syncState.conflictNotice}</p>
          )}

          <div className="sync-actions">
            <button
              type="button"
              className="companion-action-btn"
              disabled={isBusy}
              onClick={onSyncNow}
            >
              <IconRefresh size={13} />
              <span>{isBusy ? s.statuses.syncing : s.syncNowBtn}</span>
            </button>
            <div className="sync-secondary-row">
              <button
                type="button"
                className="sync-text-btn"
                onClick={onConnectFolder}
              >
                {s.changeFolderBtn}
              </button>
              <button
                type="button"
                className="sync-text-btn"
                onClick={onDisconnectFolder}
              >
                {s.disconnectBtn}
              </button>
            </div>
          </div>
        </>
      )}

      {syncState.status === 'unsupported' && (
        <p className="companion-hint">{s.unsupportedHint}</p>
      )}

      <div className="popover-divider" />

      <div className="sync-backup-section">
        <span className="sync-backup-title">{s.backupSectionTitle}</span>
        <div className="option-list">
          <button type="button" className="option-row" onClick={onExportBackup}>
            <span className="option-row__label">{s.exportBackupBtn}</span>
            <span className="option-row__meta">.json</span>
          </button>
          <button
            type="button"
            className="option-row"
            onClick={() => backupInputRef.current?.click()}
          >
            <span className="option-row__label">{s.importBackupBtn}</span>
            <span className="option-row__meta">.json</span>
          </button>
        </div>
        {backupNotice && <p className="sync-notice">{backupNotice}</p>}
      </div>

      <input
        ref={backupInputRef}
        type="file"
        accept=".json,application/json"
        className="visually-hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            void Promise.resolve(onImportBackup(file)).then((msg) => {
              if (msg) setBackupNotice(msg);
            });
          }
          e.target.value = '';
        }}
      />
    </div>
  );
};
