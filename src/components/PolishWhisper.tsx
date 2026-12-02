import React from 'react';
import { STRINGS } from '../i18n';
import type { Language, PolishNotice } from '../types';
import { IconClose, IconSpark, IconUndo } from './Icons';

interface PolishWhisperProps {
  lang: Language;
  loading: boolean;
  notice: PolishNotice | null;
  onUndo: () => void;
  onDismiss: () => void;
}

export const PolishWhisper: React.FC<PolishWhisperProps> = ({
  lang,
  loading,
  notice,
  onUndo,
  onDismiss,
}) => {
  if (!loading && !notice) return null;
  const t = STRINGS[lang].whispers;

  return (
    <div className="polish-whisper" role="status" aria-live="polite">
      <span className="nudge-whisper__icon" aria-hidden="true">
        <IconSpark size={13} />
      </span>
      <span className="nudge-whisper__text">
        {loading ? t.refining : notice?.summary}
      </span>
      {!loading && notice && (
        <div className="nudge-whisper__actions">
          {notice.canUndo && (
            <button
              type="button"
              className="polish-whisper__undo-btn"
              onClick={onUndo}
              title={STRINGS[lang].topBar.undoTitle}
            >
              <IconUndo size={12} />
              <span>{t.undo}</span>
            </button>
          )}
          <button
            type="button"
            className="nudge-whisper__btn"
            onClick={onDismiss}
            title={t.dismiss}
            aria-label={t.dismiss}
          >
            <IconClose size={12} />
          </button>
        </div>
      )}
    </div>
  );
};
