import React, { useEffect, useState } from 'react';
import { OnlyTypeLogo } from './Logo';
import { IconHeadphones } from './Icons';

interface IntroVeilProps {
  onEnter: (withAudio: boolean) => void;
}

export const IntroVeil: React.FC<IntroVeilProps> = ({ onEnter }) => {
  const [exiting, setExiting] = useState(false);

  const handleStart = (withAudio: boolean) => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => {
      onEnter(withAudio);
    }, 520);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleStart(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div
      className={`intro-veil ${exiting ? 'intro-veil--exiting' : ''}`}
      role="dialog"
      aria-label="Welcome to OnlyType"
    >
      <div className="intro-veil__inner">
        <div className="intro-veil__logo-wrap">
          <OnlyTypeLogo size={68} className="intro-veil__logo" />
        </div>

        <h1 className="intro-veil__title">OnlyType</h1>
        <p className="intro-veil__subtitle">
          A quiet room for uninterrupted thought.
        </p>

        <div className="intro-veil__cue">
          <IconHeadphones size={15} />
          <span>Put on your headphones for ambient sound &amp; tactile keystrokes</span>
        </div>

        <div className="intro-veil__actions">
          <button
            type="button"
            className="intro-veil__primary-btn"
            onClick={() => handleStart(true)}
          >
            Begin Writing
          </button>
          <button
            type="button"
            className="intro-veil__quiet-btn"
            onClick={() => handleStart(false)}
          >
            Enter silently
          </button>
        </div>

        <p className="intro-veil__hint">Press Enter to begin</p>
      </div>
    </div>
  );
};
