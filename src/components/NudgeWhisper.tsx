import React from 'react';
import { IconClose, IconRefresh, IconSpark } from './Icons';

interface NudgeWhisperProps {
  question: string | null;
  loading: boolean;
  onRefresh: () => void;
  onDismiss: () => void;
}

export const NudgeWhisper: React.FC<NudgeWhisperProps> = ({
  question,
  loading,
  onRefresh,
  onDismiss,
}) => {
  if (!question && !loading) return null;

  return (
    <div className="nudge-whisper" role="status" aria-live="polite">
      <span className="nudge-whisper__icon" aria-hidden="true">
        <IconSpark size={13} />
      </span>
      <span className="nudge-whisper__text">
        {loading ? 'Listening quietly...' : question}
      </span>
      {!loading && (
        <div className="nudge-whisper__actions">
          <button
            type="button"
            className="nudge-whisper__btn"
            onClick={onRefresh}
            title="Another question"
            aria-label="Offer another question"
          >
            <IconRefresh size={12} />
          </button>
          <button
            type="button"
            className="nudge-whisper__btn"
            onClick={onDismiss}
            title="Dismiss"
            aria-label="Dismiss nudge"
          >
            <IconClose size={12} />
          </button>
        </div>
      )}
    </div>
  );
};
