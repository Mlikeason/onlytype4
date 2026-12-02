import React, { useEffect, useRef, useState } from 'react';
import type { MoodProfile } from '../ai/calmAiEngine';
import { AMBIENT_TRACKS, type AmbientTrackId } from '../audio/ambientEngine';
import { KEYSTROKE_PROFILES, type KeystrokeProfileId } from '../audio/keystrokeEngine';
import { STRINGS } from '../i18n';
import { THEMES } from '../themes/backgrounds';
import {
  FONT_OPTIONS,
  FONT_SIZES,
  type AiSettings,
  type CloudSyncState,
  type FontFamilyId,
  type Language,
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
  IconGoogleDrive,
  IconNewDoc,
  IconSpark,
  IconTypewriter,
  IconTypography,
  IconVolume,
} from './Icons';
import { GoogleDriveSyncPopover } from './GoogleDriveSyncPopover';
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
  | 'sync'
  | 'export'
  | null;

interface ControlRailProps {
  lang: Language;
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
  cloudSyncState: CloudSyncState;
  onSetClientId: (clientId: string) => void;
  onConnectGoogleDrive: (overrideClientId?: string) => void;
  onReconnectGoogleDrive: () => void;
  onSyncNow: () => void;
  onDisconnectGoogleDrive: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => string | null | Promise<string | null>;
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
  lang,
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
  cloudSyncState,
  onSetClientId,
  onConnectGoogleDrive,
  onReconnectGoogleDrive,
  onSyncNow,
  onDisconnectGoogleDrive,
  onExportBackup,
  onImportBackup,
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

  const rootStrings = STRINGS[lang];
  const r = rootStrings.rail;
  const p = rootStrings.popovers;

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
                <span className="popover-title">{p.atmosphereTitle}</span>
                <span className="popover-meta">{p.scenesCount(THEMES.length)}</span>
              </div>
              <div className="theme-grid">
                {THEMES.map((t) => {
                  const active = t.id === preferences.theme;
                  const meta = rootStrings.themes[t.id];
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
                      <span className="theme-card__name">{meta.name}</span>
                      <span className="theme-card__tagline">{meta.tagline}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activePopover === 'typography' && (
            <div className="popover-section">
              <div className="popover-header">
                <span className="popover-title">{p.typographyTitle}</span>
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
                      <span className="option-row__meta">
                        {rootStrings.fontCategories[f.id]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="popover-divider" />
              <div className="size-row">
                <span className="size-row__title">{p.textSize}</span>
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
                <span className="popover-title">{p.ambientTitle}</span>
                <span className="popover-meta">
                  {preferences.ambientTrack === 'off' ? p.silent : p.playing}
                </span>
              </div>
              <div className="slider-row">
                <IconVolume
                  muted={
                    preferences.ambientVolume === 0 || preferences.ambientTrack === 'off'
                  }
                />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={preferences.ambientVolume}
                  aria-label={p.ambientTitle}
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
                  <span className="option-row__label">{p.silenceOption}</span>
                  <span className="option-row__meta">{p.silenceSub}</span>
                </button>
                {AMBIENT_TRACKS.map((track) => {
                  const active = track.id === preferences.ambientTrack;
                  const trackStrings =
                    track.id !== 'off' ? rootStrings.ambientTracks[track.id] : null;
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
                          {trackStrings ? trackStrings.name : track.name}
                        </span>
                        <span className="option-row__sub">
                          {trackStrings ? trackStrings.subtitle : track.subtitle}
                        </span>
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
                <span className="popover-title">{p.keystrokeTitle}</span>
                <span className="popover-meta">{p.clickToPreview}</span>
              </div>
              <div className="slider-row">
                <IconVolume
                  muted={
                    preferences.keystrokeVolume === 0 ||
                    preferences.keystrokeProfile === 'off'
                  }
                />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={preferences.keystrokeVolume}
                  aria-label={p.keystrokeTitle}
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
                  <span className="option-row__label">{p.mutedKeys}</span>
                  <span className="option-row__meta">{p.mutedKeysSub}</span>
                </button>
                {KEYSTROKE_PROFILES.map((profile) => {
                  const active = profile.id === preferences.keystrokeProfile;
                  const profStrings =
                    profile.id !== 'off'
                      ? rootStrings.keystrokeProfiles[profile.id]
                      : null;
                  return (
                    <button
                      key={profile.id}
                      type="button"
                      className={`option-row ${active ? 'is-active' : ''}`}
                      onClick={() => onSelectKeystroke(profile.id)}
                    >
                      <span className="option-row__main">
                        <span className="option-row__label">
                          {profStrings ? profStrings.name : profile.name}
                        </span>
                        <span className="option-row__sub">
                          {profStrings ? profStrings.subtitle : profile.subtitle}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activePopover === 'companion' && (
            <QuietCompanionPopover
              lang={lang}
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

          {activePopover === 'sync' && (
            <GoogleDriveSyncPopover
              lang={lang}
              syncState={cloudSyncState}
              onSetClientId={onSetClientId}
              onConnectGoogleDrive={onConnectGoogleDrive}
              onReconnectGoogleDrive={onReconnectGoogleDrive}
              onSyncNow={onSyncNow}
              onDisconnectGoogleDrive={onDisconnectGoogleDrive}
              onExportBackup={onExportBackup}
              onImportBackup={onImportBackup}
            />
          )}

          {activePopover === 'export' && (
            <div className="popover-section">
              <div className="popover-header">
                <span className="popover-title">{p.documentTitle}</span>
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
                  <span className="option-row__label">{p.downloadTxt}</span>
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
                  <span className="option-row__label">{p.downloadMd}</span>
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
                  <span className="option-row__label">{p.printPdf}</span>
                  <span className="option-row__meta">PDF</span>
                </button>
                <div className="popover-divider" />
                <button
                  type="button"
                  className="option-row"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <span className="option-row__label">{p.importFile}</span>
                  <span className="option-row__meta">.txt / .md</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <nav className="control-rail">
        <RailButton
          label={r.atmosphere}
          active={activePopover === 'atmosphere'}
          hovered={hoveredBtn === 'atmosphere'}
          onHover={setHoveredBtn}
          id="atmosphere"
          onClick={() => togglePopover('atmosphere')}
        >
          <IconAtmosphere />
        </RailButton>

        <RailButton
          label={r.typography}
          active={activePopover === 'typography'}
          hovered={hoveredBtn === 'typography'}
          onHover={setHoveredBtn}
          id="typography"
          onClick={() => togglePopover('typography')}
        >
          <IconTypography />
        </RailButton>

        <RailButton
          label={r.ambient}
          active={activePopover === 'ambient'}
          hovered={hoveredBtn === 'ambient'}
          onHover={setHoveredBtn}
          id="ambient"
          onClick={() => togglePopover('ambient')}
        >
          <IconAmbientSound />
        </RailButton>

        <RailButton
          label={r.keystroke}
          active={activePopover === 'keystroke'}
          hovered={hoveredBtn === 'keystroke'}
          onHover={setHoveredBtn}
          id="keystroke"
          onClick={() => togglePopover('keystroke')}
        >
          <IconTypewriter />
        </RailButton>

        <RailButton
          label={isFullscreen ? r.exitFullscreen : r.fullscreen}
          active={isFullscreen}
          hovered={hoveredBtn === 'fullscreen'}
          onHover={setHoveredBtn}
          id="fullscreen"
          onClick={onToggleFullscreen}
        >
          <IconFullscreen active={isFullscreen} />
        </RailButton>

        <RailButton
          label={preferences.ai.enabled ? r.companion : r.companionPure}
          active={activePopover === 'companion'}
          hovered={hoveredBtn === 'companion'}
          onHover={setHoveredBtn}
          id="companion"
          onClick={() => togglePopover('companion')}
        >
          <IconSpark />
        </RailButton>

        <div className="control-rail__sep" />

        <RailButton
          label={r.newPiece}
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
          label={r.drafts}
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
          label={r.cloudSync}
          active={activePopover === 'sync'}
          hovered={hoveredBtn === 'sync'}
          onHover={setHoveredBtn}
          id="sync"
          dot={
            cloudSyncState.status === 'connected'
              ? 'ok'
              : cloudSyncState.status === 'syncing' || cloudSyncState.status === 'connecting'
                ? 'ok-pulse'
                : cloudSyncState.status === 'needs-reauth' || cloudSyncState.status === 'error'
                  ? 'warn-pulse'
                  : undefined
          }
          onClick={() => togglePopover('sync')}
        >
          <IconGoogleDrive />
        </RailButton>

        <RailButton
          label={r.exportImport}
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
  hovered: boolean;
  dot?: 'ok' | 'ok-pulse' | 'warn-pulse';
  onHover: (id: string | null) => void;
  onClick: () => void;
  children: React.ReactNode;
}

const RailButton: React.FC<RailButtonProps> = ({
  id,
  label,
  active,
  hovered,
  dot,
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
      {dot && (
        <span
          className={`rail-btn__dot ${
            dot === 'ok'
              ? 'is-ok'
              : dot === 'ok-pulse'
                ? 'is-ok is-pulse'
                : 'is-warn is-pulse'
          }`}
          aria-hidden="true"
        />
      )}
    </button>
  </div>
);
