import React, { useEffect } from 'react';
import type { WritingDocument } from '../types';
import { IconClose, IconNewDoc, IconTrash } from './Icons';

interface DraftsDrawerProps {
  open: boolean;
  documents: WritingDocument[];
  activeDocId: string;
  onClose: () => void;
  onSelectDoc: (id: string) => void;
  onCreateDoc: () => void;
  onDeleteDoc: (id: string) => void;
}

export function deriveDocTitle(content: string): string {
  const firstLine = content
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line.length > 0);
  if (!firstLine) return 'Untitled Piece';
  const cleaned = firstLine.replace(/^#+\s*/, '');
  return cleaned.length > 48 ? `${cleaned.slice(0, 48)}...` : cleaned;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export const DraftsDrawer: React.FC<DraftsDrawerProps> = ({
  open,
  documents,
  activeDocId,
  onClose,
  onSelectDoc,
  onCreateDoc,
  onDeleteDoc,
}) => {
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
        aria-label="Drafts"
      >
        <div className="drafts-drawer__header">
          <div>
            <h2 className="drafts-drawer__title">Drafts</h2>
            <p className="drafts-drawer__sub">Stored privately in this browser</p>
          </div>
          <div className="drafts-drawer__actions">
            <button
              type="button"
              className="drawer-icon-btn"
              title="New Piece"
              aria-label="New Piece"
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
              title="Close"
              aria-label="Close drafts"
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
                    {doc.customTitle || deriveDocTitle(doc.content)}
                  </span>
                  <span className="draft-item__snippet">
                    {snippet || 'Empty page...'}
                  </span>
                  {doc.tags && doc.tags.length > 0 && (
                    <span className="draft-item__tags">
                      {doc.tags.map((t) => (
                        <span key={t} className="tag-chip">
                          #{t}
                        </span>
                      ))}
                    </span>
                  )}
                  <span className="draft-item__meta">
                    {words} {words === 1 ? 'word' : 'words'} · {formatRelativeTime(doc.updatedAt)}
                  </span>
                </button>
                {documents.length > 1 && (
                  <button
                    type="button"
                    className="draft-item__delete"
                    aria-label="Delete draft"
                    title="Delete draft"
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
