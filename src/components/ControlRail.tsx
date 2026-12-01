import React, { useEffect, useRef, useState } from 'react';
import type { MoodProfile } from '../ai/calmAiEngine';
import { AMBIENT_TRACKS, type AmbientTrackId } from '../audio/ambientEngine';
import { KEYSTROKE_PROFILES, type KeystrokeProfileId } from '../audio/keystrokeEngine';
import { THEMES } from '../themes/backgrounds';
import {
  FONT_OPTIONS,
  FONT_SIZES,
  type AiSettings,
  type FontFamilyId,
  type PolishMode,
  type PolishNotice,
  type ReflectionResult,
  type TextSelectionRange,
  type ThemeId,
  type UserPreferences,
} from '../types';
import {
  IconAmbientSound,
  IconAtmosphere,
  IconCheck,
  IconDrafts,
  IconExport,
  IconFullscreen,
  IconNewDoc,
  IconSpark,
  IconTypewriter,
  IconTypography,
  IconVolume,
} from './Icons';
import {
  QuietCompanionPopover,
  type CompanionTab,
} from './QuietCompanionPopover';

export type PopoverId =
  | 'atmosphere'
  | 'typography'
  | 'ambient'
  | 'keystroke'
  | 'companion'
  | 'export'
  | null;

interface ControlRailProps {
  visible: boolean;
  preferences: UserPreferences;
  isFullscreen: boolean;
  activePopover: PopoverId;
  companionTab: CompanionTab;
  sensedMood: MoodProfile;
  hasText: boolean;
  selection: TextSelectionRange | null;
  nudgeText: string | null;
  nudgeLoading: boolean;
  reflectionResult: ReflectionResult | null;
  reflectionLoading: boolean;
  reflectionError: string | null;
  polishNotice: PolishNotice | null;
  canUndoPolish: boolean;
  polishLoading: boolean;
  polishError: string | null;
  onSetActivePopover: (id: PopoverId) => void;
  onSetCompanionTab: (tab: CompanionTab) => void;
  onUpdateAiSettings: (patch: Partial<AiSettings>) => void;
  onTriggerNudge: () => void;
  onTriggerReflection: () => void;
  onSaveReflectionToDraft: (res: ReflectionResult, useTitle: boolean) => void;
  onTriggerPolish: (mode: PolishMode) => void;
  onUndoPolish: () => void;
  onSelectTheme: (id: ThemeId) => void;
  onSelectFont: (id: FontFamilyId) => void;
  onSelectFontSize: (size: number) => void;
  onSelectAmbient: (id: AmbientTrackId) => void;
  onAmbientVolume: (vol: number) => void;
  onSelectKeystroke: (id: KeystrokeProfileId) => void;
  onKeystrokeVolume: (vol: number) => void;
  onToggleFullscreen: () => void;
  onNewDocument: () => void;
  onOpenDrafts: () => void;
  onExportTxt: () => void;
  onExportMarkdown: () => void;
  onPrintPdf: () => void;
  onImportFile: (file: File) => void;
}

export const ControlRail: React.FC<ControlRailProps> = ({
  visible,
  preferences,
  isFullscreen,
  activePopover,
  companionTab,
  sensedMood,
  hasText,
  selection,
  nudgeText,
  nudgeLoading,
  reflectionResult,
  reflectionLoading,
  reflectionError,
  polishNotice,
  canUndoPolish,
  polishLoading,
  polishError,
  onSetActivePopover,
  onSetCompanionTab,
  onUpdateAiSettings,
  onTriggerNudge,
  onTriggerReflection,
  onSaveReflectionToDraft,
  onTriggerPolish,
  onUndoPolish,
  onSelectTheme,
  onSelectFont,
  onSelectFontSize,
  onSelectAmbient,
  onAmbientVolume,
  onSelectKeystroke,
  onKeystrokeVolume,
  onToggleFullscreen,
  onNewDocument,
  onOpenDrafts,
  onExportTxt,
  onExportMarkdown,
  onPrintPdf,
  onImportFile,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [hoveredBtn, setHoveredBtn] = useState<string | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        activePopover &&
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        onSetActivePopover(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activePopover) {
        onSetActivePopover(null);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [activePopover, onSetActivePopover]);

  const togglePopover = (id: Exclude<PopoverId, null>) => {
    onSetActivePopover(activePopover === id ? null : id);
  };

  const isVisible = visible || activePopover !== null;

  return (
    <aside
      ref={containerRef}
      className={`control-rail-wrap ${isVisible ? 'is-visible' : 'is-hidden'}`}
      aria-label="Studio controls"
    >
      {activePopover && (
        <div className="popover-panel" role="dialog" aria-label={`${activePopover} settings`}>
          {activePopover === 'atmosphere' && (
            <div className="popover-section">
              <div className="popover-header">
                <span className="popover-title">Atmosphere</span>
                <span className="popover-meta">{THEMES.length} scenes</span>
              </div>
              <div className="theme-grid">
                {THEMES.map((t) => {
                  const active = t.id === preferences.theme;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`theme-card ${active ? 'is-active' : ''}`}
                      onClick={() => onSelectTheme(t.id)}
                    >
                      <span
                        className="theme-card__swatch"
                        style={{ background: t.swatch }}
                      >
                        {active && (
                          <span className="theme-card__check">
                            <IconCheck size={12} />
                          </span>
                        )}
                      </span>
                      <span className="theme-card__name">{t.name}</span>
                      <span className="theme-card__tagline">{t.tagline}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activePopover === 'typography' && (
            <div className="popover-section">
              <div className="popover-header">
                <span className="popover-title">Typography</span>
              </div>
              <div className="option-list">
                {FONT_OPTIONS.map((f) => {
                  const active = f.id === preferences.fontFamily;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      className={`option-row ${active ? 'is-active' : ''}`}
                      onClick={() => onSelectFont(f.id)}
                    >
                      <span
                        className="option-row__label"
                        style={{ fontFamily: f.cssFamily }}
                      >
                        {f.label}
                      </span>
                      <span className="option-row__meta">{f.category}</span>
                    </button>
                  );
                })}
              </div>

              <div className="popover-divider" />
              <div className="size-row">
                <span className="size-row__title">Text Size</span>
                <div className="size-pills">
                  {FONT_SIZES.map((s) => (
                    <button
                      key={s.size}
                      type="button"
                      className={`size-pill ${preferences.fontSize === s.size ? 'is-active' : ''}`}
                      onClick={() => onSelectFontSize(s.size)}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activePopover === 'ambient' && (
            <div className="popover-section">
              <div className="popover-header">
                <span className="popover-title">Ambient Sound</span>
                <span className="popover-meta">
                  {preferences.ambientTrack === 'off' ? 'Silent' : 'Playing'}
                </span>
              </div>
              <div className="slider-row">
                <IconVolume muted={preferences.ambientVolume === 0 || preferences.ambientTrack === 'off'} />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={preferences.ambientVolume}
                  aria-label="Ambient sound volume"
                  onChange={(e) => onAmbientVolume(parseFloat(e.target.value))}
                  className="zen-slider"
                />
              </div>
              <div className="option-list option-list--scroll">
                <button
                  type="button"
                  className={`option-row ${preferences.ambientTrack === 'off' ? 'is-active' : ''}`}
                  onClick={() => onSelectAmbient('off')}
                >
                  <span className="option-row__label">Silence</span>
                  <span className="option-row__meta">No ambient track</span>
                </button>
                {AMBIENT_TRACKS.map((track) => {
                  const active = track.id === preferences.ambientTrack;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      className={`option-row ${active ? 'is-active' : ''}`}
                      onClick={() => onSelectAmbient(track.id)}
                    >
                      <span className="option-row__main">
                        <span className="option-row__label">
                          {active && <span className="pulse-dot" />}
                          {track.name}
                        </span>
                        <span className="option-row__sub">{track.subtitle}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activePopover === 'keystroke' && (
            <div className="popover-section">
              <div className="popover-header">
                <span className="popover-title">Typewriter Sound</span>
                <span className="popover-meta">Click to preview</span>
              </div>
              <div className="slider-row">
                <IconVolume muted={preferences.keystrokeVolume === 0 || preferences.keystrokeProfile === 'off'} />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={preferences.keystrokeVolume}
                  aria-label="Typewriter sound volume"
                  onChange={(e) => onKeystrokeVolume(parseFloat(e.target.value))}
                  className="zen-slider"
                />
              </div>
              <div className="option-list option-list--scroll">
                <button
                  type="button"
                  className={`option-row ${preferences.keystrokeProfile === 'off' ? 'is-active' : ''}`}
                  onClick={() => onSelectKeystroke('off')}
                >
                  <span className="option-row__label">Muted Keys</span>
                  <span className="option-row__meta">Silent typing</span>
                </button>
                {KEYSTROKE_PROFILES.map((profile) => {
                  const active = profile.id === preferences.keystrokeProfile;
                  return (
                    <button
                      key={profile.id}
                      type="button"
                      className={`option-row ${active ? 'is-active' : ''}`}
                      onClick={() => onSelectKeystroke(profile.id)}
                    >
                      <span className="option-row__main">
                        <span className="option-row__label">{profile.name}</span>
                        <span className="option-row__sub">{profile.subtitle}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activePopover === 'companion' && (
            <QuietCompanionPopover
              activeTab={companionTab}
              onTabChange={onSetCompanionTab}
              aiSettings={preferences.ai}
              onUpdateAiSettings={onUpdateAiSettings}
              sensedMood={sensedMood}
              ambientActive={preferences.ambientTrack !== 'off'}
              hasText={hasText}
              selection={selection}
              nudgeText={nudgeText}
              nudgeLoading={nudgeLoading}
              onTriggerNudge={onTriggerNudge}
              reflectionResult={reflectionResult}
              reflectionLoading={reflectionLoading}
              reflectionError={reflectionError}
              onTriggerReflection={onTriggerReflection}
              onSaveReflectionToDraft={onSaveReflectionToDraft}
              polishNotice={polishNotice}
              canUndoPolish={canUndoPolish}
              polishLoading={polishLoading}
              polishError={polishError}
              onTriggerPolish={onTriggerPolish}
              onUndoPolish={onUndoPolish}
            />
          )}

          {activePopover === 'export' && (
            <div className="popover-section">
              <div className="popover-header">
                <span className="popover-title">Document</span>
              </div>
              <div className="option-list">
                <button
                  type="button"
                  className="option-row"
                  onClick={() => {
                    onExportTxt();
                    onSetActivePopover(null);
                  }}
                >
                  <span className="option-row__label">Download Plain Text</span>
                  <span className="option-row__meta">.txt</span>
                </button>
                <button
                  type="button"
                  className="option-row"
                  onClick={() => {
                    onExportMarkdown();
                    onSetActivePopover(null);
                  }}
                >
                  <span className="option-row__label">Download Markdown</span>
                  <span className="option-row__meta">.md</span>
                </button>
                <button
                  type="button"
                  className="option-row"
                  onClick={() => {
                    onSetActivePopover(null);
                    window.setTimeout(onPrintPdf, 80);
                  }}
                >
                  <span className="option-row__label">Print / Save as PDF</span>
                  <span className="option-row__meta">PDF</span>
                </button>
                <div className="popover-divider" />
                <button
                  type="button"
                  className="option-row"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <span className="option-row__label">Import Text File</span>
                  <span className="option-row__meta">.txt / .md</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <nav className="control-rail">
        <RailButton
          label="Atmosphere"
          active={activePopover === 'atmosphere'}
          hovered={hoveredBtn === 'atmosphere'}
          onHover={setHoveredBtn}
          id="atmosphere"
          onClick={() => togglePopover('atmosphere')}
        >
          <IconAtmosphere />
        </RailButton>

        <RailButton
          label="Typography"
          active={activePopover === 'typography'}
          hovered={hoveredBtn === 'typography'}
          onHover={setHoveredBtn}
          id="typography"
          onClick={() => togglePopover('typography')}
        >
          <IconTypography />
        </RailButton>

        <RailButton
          label="Ambient Sound"
          active={activePopover === 'ambient'}
          indicator={preferences.ambientTrack !== 'off'}
          hovered={hoveredBtn === 'ambient'}
          onHover={setHoveredBtn}
          id="ambient"
          onClick={() => togglePopover('ambient')}
        >
          <IconAmbientSound />
        </RailButton>

        <RailButton
          label="Typewriter Sound"
          active={activePopover === 'keystroke'}
          indicator={preferences.keystrokeProfile !== 'off'}
          hovered={hoveredBtn === 'keystroke'}
          onHover={setHoveredBtn}
          id="keystroke"
          onClick={() => togglePopover('keystroke')}
        >
          <IconTypewriter />
        </RailButton>

        <RailButton
          label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          active={isFullscreen}
          hovered={hoveredBtn === 'fullscreen'}
          onHover={setHoveredBtn}
          id="fullscreen"
          onClick={onToggleFullscreen}
        >
          <IconFullscreen active={isFullscreen} />
        </RailButton>

        <RailButton
          label={preferences.ai.enabled ? 'Quiet Companion' : 'Quiet Companion (Pure Mode)'}
          active={activePopover === 'companion'}
          indicator={preferences.ai.enabled}
          hovered={hoveredBtn === 'companion'}
          onHover={setHoveredBtn}
          id="companion"
          onClick={() => togglePopover('companion')}
        >
          <IconSpark />
        </RailButton>

        <div className="control-rail__sep" />

        <RailButton
          label="New Piece"
          active={false}
          hovered={hoveredBtn === 'new'}
          onHover={setHoveredBtn}
          id="new"
          onClick={() => {
            onSetActivePopover(null);
            onNewDocument();
          }}
        >
          <IconNewDoc />
        </RailButton>

        <RailButton
          label="Drafts"
          active={false}
          hovered={hoveredBtn === 'drafts'}
          onHover={setHoveredBtn}
          id="drafts"
          onClick={() => {
            onSetActivePopover(null);
            onOpenDrafts();
          }}
        >
          <IconDrafts />
        </RailButton>

        <RailButton
          label="Export & Import"
          active={activePopover === 'export'}
          hovered={hoveredBtn === 'export'}
          onHover={setHoveredBtn}
          id="export"
          onClick={() => togglePopover('export')}
        >
          <IconExport />
        </RailButton>
      </nav>

      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.md,.markdown,text/plain"
        className="visually-hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onImportFile(file);
            onSetActivePopover(null);
          }
          e.target.value = '';
        }}
      />
    </aside>
  );
};

interface RailButtonProps {
  id: string;
  label: string;
  active: boolean;
  indicator?: boolean;
  hovered: boolean;
  onHover: (id: string | null) => void;
  onClick: () => void;
  children: React.ReactNode;
}

const RailButton: React.FC<RailButtonProps> = ({
  id,
  label,
  active,
  indicator,
  hovered,
  onHover,
  onClick,
  children,
}) => (
  <div className="rail-btn-wrap">
    {hovered && <span className="rail-tooltip">{label}</span>}
    <button
      type="button"
      className={`rail-btn ${active ? 'is-active' : ''}`}
      aria-label={label}
      onMouseEnter={() => onHover(id)}
      onMouseLeave={() => onHover(null)}
      onClick={onClick}
    >
      {children}
      {indicator && <span className="rail-btn__dot" />}
    </button>
  </div>
);
