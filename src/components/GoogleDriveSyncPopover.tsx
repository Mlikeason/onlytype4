import React, { useEffect, useRef, useState } from 'react';
import { formatRelativeTime, STRINGS } from '../i18n';
import type { CloudSyncState, Language } from '../types';
import {
  IconExternalLink,
  IconFolder,
  IconGoogleDrive,
  IconRefresh,
} from './Icons';

interface GoogleDriveSyncPopoverProps {
  lang: Language;
  syncState: CloudSyncState;
  onSetClientId: (clientId: string) => void;
  onConnectGoogleDrive: (overrideClientId?: string) => void;
  onReconnectGoogleDrive: () => void;
  onSyncNow: () => void;
  onDisconnectGoogleDrive: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => string | null | Promise<string | null>;
}

export const GoogleDriveSyncPopover: React.FC<GoogleDriveSyncPopoverProps> = ({
  lang,
  syncState,
  onSetClientId,
  onConnectGoogleDrive,
  onReconnectGoogleDrive,
  onSyncNow,
  onDisconnectGoogleDrive,
  onExportBackup,
  onImportBackup,
}) => {
  const s = STRINGS[lang].sync;
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [draftClientId, setDraftClientId] = useState(syncState.clientId);
  const [editingClientId, setEditingClientId] = useState(!syncState.clientId);

  useEffect(() => {
    setDraftClientId(syncState.clientId);
  }, [syncState.clientId]);

  const statusText = s.statuses[syncState.status];
  const isBusy = syncState.status === 'syncing' || syncState.status === 'connecting';

  const pillClass =
    syncState.status === 'connected'
      ? 'is-connected'
      : syncState.status === 'needs-reauth' || syncState.status === 'error'
        ? 'is-warning'
        : '';

  const currentOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://mlikeason.github.io';

  const showConfigEditor = !syncState.clientId || editingClientId;

  const handleSaveAndConnect = () => {
    const cleaned = draftClientId.trim();
    onSetClientId(cleaned);
    if (cleaned) {
      setEditingClientId(false);
    }
    onConnectGoogleDrive(cleaned);
  };

  return (
    <div className="popover-section sync-panel">
      <div className="popover-header">
        <span className="popover-title sync-title-with-icon">
          <IconGoogleDrive size={14} />
          <span>{s.title}</span>
        </span>
        <span className={`sync-status-pill ${pillClass}`}>{statusText}</span>
      </div>

      {(syncState.status === 'connected' ||
        syncState.status === 'syncing' ||
        (syncState.status === 'error' && Boolean(syncState.userEmail))) && (
        <>
          <div className="sync-folder-card">
            <div className="sync-folder-card__name">
              <IconFolder size={14} />
              <span>Google Drive · {syncState.folderName}</span>
            </div>
            {syncState.userEmail && (
              <div className="sync-account-email">{syncState.userEmail}</div>
            )}
            <div className="sync-folder-card__meta">
              {s.syncedCount(syncState.syncedCount)} ·{' '}
              {syncState.lastSyncedAt
                ? `${s.lastSyncedLabel}${formatRelativeTime(syncState.lastSyncedAt, lang)}`
                : s.neverSynced}
            </div>
            {syncState.folderId && (
              <a
                href={`https://drive.google.com/drive/folders/${encodeURIComponent(
                  syncState.folderId
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="sync-drive-link"
              >
                <span>{s.openInDrive}</span>
                <IconExternalLink size={11} />
              </a>
            )}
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
                onClick={onDisconnectGoogleDrive}
              >
                {s.signOutBtn}
              </button>
            </div>
          </div>
        </>
      )}

      {syncState.status === 'needs-reauth' && (
        <>
          <div className="sync-folder-card">
            <div className="sync-folder-card__name">
              <IconFolder size={14} />
              <span>Google Drive · {syncState.folderName}</span>
            </div>
            {syncState.userEmail && (
              <div className="sync-account-email">{syncState.userEmail}</div>
            )}
            <div className="sync-folder-card__meta">{s.needsReauthHint}</div>
          </div>
          {syncState.error && <p className="sync-notice is-error">{syncState.error}</p>}
          <div className="sync-actions">
            <button
              type="button"
              className="companion-action-btn"
              disabled={isBusy}
              onClick={onReconnectGoogleDrive}
            >
              <IconGoogleDrive size={14} />
              <span>{s.reconnectBtn}</span>
            </button>
            <div className="sync-secondary-row">
              <button
                type="button"
                className="sync-text-btn"
                onClick={() => {
                  setEditingClientId(true);
                  onDisconnectGoogleDrive();
                }}
              >
                {s.editClientIdBtn}
              </button>
              <button
                type="button"
                className="sync-text-btn"
                onClick={onDisconnectGoogleDrive}
              >
                {s.signOutBtn}
              </button>
            </div>
          </div>
        </>
      )}

      {(syncState.status === 'disconnected' ||
        syncState.status === 'connecting' ||
        (syncState.status === 'error' && !syncState.userEmail)) && (
        <>
          <p className="companion-hint">{s.disconnectedHint}</p>

          {showConfigEditor ? (
            <div className="sync-actions">
              <label className="engine-field">
                <span>{s.clientIdLabel}</span>
                <input
                  type="text"
                  className="sync-input"
                  value={draftClientId}
                  onChange={(e) => setDraftClientId(e.target.value)}
                  placeholder={s.clientIdPlaceholder}
                  spellCheck={false}
                />
              </label>

              {syncState.error && <p className="sync-notice is-error">{syncState.error}</p>}

              <button
                type="button"
                className="companion-action-btn"
                disabled={isBusy || !draftClientId.trim()}
                onClick={handleSaveAndConnect}
              >
                <IconGoogleDrive size={14} />
                <span>{isBusy ? s.statuses.connecting : s.saveAndConnectBtn}</span>
              </button>

              {syncState.clientId && (
                <div className="sync-secondary-row">
                  <button
                    type="button"
                    className="sync-text-btn"
                    onClick={() => {
                      setDraftClientId(syncState.clientId);
                      setEditingClientId(false);
                    }}
                  >
                    {s.cancelEditBtn}
                  </button>
                </div>
              )}

              <p className="sync-setup-steps">{s.setupGuide(currentOrigin)}</p>
            </div>
          ) : (
            <div className="sync-actions">
              {syncState.error && <p className="sync-notice is-error">{syncState.error}</p>}
              <button
                type="button"
                className="companion-action-btn"
                disabled={isBusy}
                onClick={() => onConnectGoogleDrive()}
              >
                <IconGoogleDrive size={14} />
                <span>{isBusy ? s.statuses.connecting : s.connectBtn}</span>
              </button>
              <div className="sync-secondary-row">
                <button
                  type="button"
                  className="sync-text-btn"
                  onClick={() => setEditingClientId(true)}
                >
                  {s.editClientIdBtn}
                </button>
              </div>
            </div>
          )}
        </>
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
