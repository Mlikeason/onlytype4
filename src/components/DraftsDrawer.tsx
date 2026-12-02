import React, { useEffect } from 'react';
import { countWords, formatRelativeTime, STRINGS } from '../i18n';
import type { FolderSyncState, Language, WritingDocument } from '../types';
import { IconClose, IconNewDoc, IconRefresh, IconTrash } from './Icons';

interface DraftsDrawerProps {
  lang: Language;
  open: boolean;
  documents: WritingDocument[];
  activeDocId: string;
  syncState: FolderSyncState;
  onClose: () => void;
  onSelectDoc: (id: string) => void;
  onCreateDoc: () => void;
  onDeleteDoc: (id: string) => void;
  onOpenSync: () => void;
  onSyncNow: () => void;
  onReconnectSync: () => void;
}

export function deriveDocTitle(content: string, fallback = 'Untitled Piece'): string {
  const firstLine = content
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line.length > 0);
  if (!firstLine) return fallback;
  const cleaned = firstLine.replace(/^#+\s*/, '');
  return cleaned.length > 48 ? `${cleaned.slice(0, 48)}...` : cleaned;
}

export const DraftsDrawer: React.FC<DraftsDrawerProps> = ({
  lang,
  open,
  documents,
  activeDocId,
  syncState,
  onClose,
  onSelectDoc,
  onCreateDoc,
  onDeleteDoc,
  onOpenSync,
  onSyncNow,
  onReconnectSync,
}) => {
  const t = STRINGS[lang].drafts;
  const s = STRINGS[lang].sync;

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  if (!open) return null;

  const sorted = [...documents].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside
        className="drafts-drawer"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={t.title}
      >
        <div className="drafts-drawer__header">
          <div>
            <h2 className="drafts-drawer__title">{t.title}</h2>
            {syncState.status === 'connected' || syncState.status === 'syncing' ? (
              <p className="drafts-drawer__sub">
                {t.syncedTo(syncState.folderName ?? 'OnlyType')}
              </p>
            ) : syncState.status === 'needs-permission' ? (
              <button
                type="button"
                className="drafts-drawer__sync-link"
                onClick={onReconnectSync}
              >
                {t.reconnectSync(syncState.folderName ?? 'OnlyType')}
              </button>
            ) : syncState.status === 'disconnected' || syncState.status === 'error' ? (
              <p className="drafts-drawer__sub">
                {t.subtitle} ·{' '}
                <button
                  type="button"
                  className="drafts-drawer__sync-link"
                  onClick={() => {
                    onClose();
                    onOpenSync();
                  }}
                >
                  {t.setupSync}
                </button>
              </p>
            ) : (
              <p className="drafts-drawer__sub">{t.subtitle}</p>
            )}
          </div>
          <div className="drafts-drawer__actions">
            {(syncState.status === 'connected' || syncState.status === 'syncing') && (
              <button
                type="button"
                className="drawer-icon-btn"
                title={s.syncNowBtn}
                aria-label={s.syncNowBtn}
                disabled={syncState.status === 'syncing'}
                onClick={onSyncNow}
              >
                <IconRefresh size={14} />
              </button>
            )}
            <button
              type="button"
              className="drawer-icon-btn"
              title={t.newPiece}
              aria-label={t.newPiece}
              onClick={() => {
                onCreateDoc();
                onClose();
              }}
            >
              <IconNewDoc size={16} />
            </button>
            <button
              type="button"
              className="drawer-icon-btn"
              title={t.close}
              aria-label={t.close}
              onClick={onClose}
            >
              <IconClose size={16} />
            </button>
          </div>
        </div>

        <div className="drafts-drawer__list">
          {sorted.map((doc) => {
            const active = doc.id === activeDocId;
            const words = countWords(doc.content);
            const snippet = doc.content.trim().slice(0, 92);
            return (
              <div
                key={doc.id}
                className={`draft-item ${active ? 'is-active' : ''}`}
              >
                <button
                  type="button"
                  className="draft-item__main"
                  onClick={() => {
                    onSelectDoc(doc.id);
                    onClose();
                  }}
                >
                  <span className="draft-item__title">
                    {doc.customTitle || deriveDocTitle(doc.content, t.untitled)}
                  </span>
                  <span className="draft-item__snippet">
                    {snippet || t.emptySnippet}
                  </span>
                  {doc.tags && doc.tags.length > 0 && (
                    <span className="draft-item__tags">
                      {doc.tags.map((tag) => (
                        <span key={tag} className="tag-chip">
                          #{tag}
                        </span>
                      ))}
                    </span>
                  )}
                  <span className="draft-item__meta">
                    {t.wordCount(words)} · {formatRelativeTime(doc.updatedAt, lang)}
                  </span>
                </button>
                {documents.length > 1 && (
                  <button
                    type="button"
                    className="draft-item__delete"
                    aria-label={t.deleteDraft}
                    title={t.deleteDraft}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteDoc(doc.id);
                    }}
                  >
                    <IconTrash size={14} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
};
