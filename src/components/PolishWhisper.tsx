import React from 'react';
import type { PolishNotice } from '../types';
import { IconClose, IconSpark, IconUndo } from './Icons';

interface PolishWhisperProps {
  loading: boolean;
  notice: PolishNotice | null;
  onUndo: () => void;
  onDismiss: () => void;
}

export const PolishWhisper: React.FC<PolishWhisperProps> = ({
  loading,
  notice,
  onUndo,
  onDismiss,
}) => {
  if (!loading && !notice) return null;

  return (
    <div className="polish-whisper" role="status" aria-live="polite">
      <span className="nudge-whisper__icon" aria-hidden="true">
        <IconSpark size={13} />
      </span>
      <span className="nudge-whisper__text">
        {loading ? 'Refining gently...' : notice?.summary}
      </span>
      {!loading && notice && (
        <div className="nudge-whisper__actions">
          {notice.canUndo && (
            <button
              type="button"
              className="polish-whisper__undo-btn"
              onClick={onUndo}
              title="Undo (⌘Z / Ctrl+Z)"
            >
              <IconUndo size={12} />
              <span>Undo</span>
            </button>
          )}
          <button
            type="button"
            className="nudge-whisper__btn"
            onClick={onDismiss}
            title="Dismiss"
            aria-label="Dismiss polish notice"
          >
            <IconClose size={12} />
          </button>
        </div>
      )}
    </div>
  );
};
