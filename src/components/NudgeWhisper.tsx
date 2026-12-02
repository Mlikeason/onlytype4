import React from 'react';
import { STRINGS } from '../i18n';
import type { Language } from '../types';
import { IconClose, IconRefresh, IconSpark } from './Icons';

interface NudgeWhisperProps {
  lang: Language;
  question: string | null;
  loading: boolean;
  onRefresh: () => void;
  onDismiss: () => void;
}

export const NudgeWhisper: React.FC<NudgeWhisperProps> = ({
  lang,
  question,
  loading,
  onRefresh,
  onDismiss,
}) => {
  if (!question && !loading) return null;
  const t = STRINGS[lang].whispers;

  return (
    <div className="nudge-whisper" role="status" aria-live="polite">
      <span className="nudge-whisper__icon" aria-hidden="true">
        <IconSpark size={13} />
      </span>
      <span className="nudge-whisper__text">
        {loading ? t.listening : question}
      </span>
      {!loading && (
        <div className="nudge-whisper__actions">
          <button
            type="button"
            className="nudge-whisper__btn"
            onClick={onRefresh}
            title={t.anotherQuestion}
            aria-label={t.anotherQuestion}
          >
            <IconRefresh size={12} />
          </button>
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
