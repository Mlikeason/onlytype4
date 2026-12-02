import React, { useEffect, useState } from 'react';
import { STRINGS } from '../i18n';
import type { Language } from '../types';
import { OnlyTypeLogo } from './Logo';
import { IconGlobe, IconHeadphones } from './Icons';

interface IntroVeilProps {
  lang: Language;
  onToggleLang: () => void;
  onEnter: (withAudio: boolean) => void;
}

export const IntroVeil: React.FC<IntroVeilProps> = ({
  lang,
  onToggleLang,
  onEnter,
}) => {
  const [exiting, setExiting] = useState(false);
  const t = STRINGS[lang];

  const handleStart = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => {
      onEnter(true);
    }, 520);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleStart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div
      className={`intro-veil ${exiting ? 'intro-veil--exiting' : ''}`}
      onClick={handleStart}
      role="dialog"
      aria-label="Welcome to OnlyType"
    >
      <button
        type="button"
        className="intro-lang-btn"
        onClick={(e) => {
          e.stopPropagation();
          onToggleLang();
        }}
        title={t.topBar.switchLangTitle}
        aria-label={t.topBar.switchLangTitle}
      >
        <IconGlobe size={14} />
      </button>

      <div className="intro-veil__inner">
        <div className="intro-veil__logo-wrap">
          <OnlyTypeLogo size={92} variant="gold-glow" className="intro-veil__logo" />
        </div>

        <h1 className="intro-veil__title">OnlyType</h1>

        <div className="intro-veil__cue">
          <IconHeadphones size={15} />
          <span>{t.intro.cue}</span>
        </div>

        <p className="intro-veil__hint">{t.intro.hint}</p>
      </div>
    </div>
  );
};
