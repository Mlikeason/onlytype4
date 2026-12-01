import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  generateNudge,
  generateReflection,
  MOOD_PROFILES,
  polishText,
  senseMood,
  type MoodProfile,
} from './ai/calmAiEngine';
import { ambientEngine, type AmbientTrackId } from './audio/ambientEngine';
import { ensureAudioReady } from './audio/audioContext';
import { keystrokeEngine, type KeystrokeProfileId } from './audio/keystrokeEngine';
import { AtmosphereCanvas } from './components/AtmosphereCanvas';
import { ControlRail, type PopoverId } from './components/ControlRail';
import { deriveDocTitle, DraftsDrawer } from './components/DraftsDrawer';
import { Editor } from './components/Editor';
import { IntroVeil } from './components/IntroVeil';
import { OnlyTypeWordmark } from './components/Logo';
import { NudgeWhisper } from './components/NudgeWhisper';
import { PolishWhisper } from './components/PolishWhisper';
import type { CompanionTab } from './components/QuietCompanionPopover';
import { useLocalStorage } from './hooks/useLocalStorage';
import { getThemeById } from './themes/backgrounds';
import {
  FONT_OPTIONS,
  type AiSettings,
  type FontFamilyId,
  type PolishMode,
  type PolishNotice,
  type PolishUndoEntry,
  type ReflectionResult,
  type TextSelectionRange,
  type ThemeId,
  type UserPreferences,
  type WritingDocument,
} from './types';

const DEFAULT_AI_SETTINGS: AiSettings = {
  enabled: true,
  provider: 'local',
  apiKey: '',
  baseUrl: 'https://api.openai.com/v1',
  model: '',
  sensoryTint: true,
  sensorySound: false,
};

const DEFAULT_PREFS: UserPreferences = {
  theme: 'white-mist',
  fontFamily: 'eb-garamond',
  fontSize: 22,
  columnWidth: 680,
  ambientTrack: 'omm-drift',
  ambientVolume: 0.52,
  keystrokeProfile: 'vintage-olivetti',
  keystrokeVolume: 0.65,
  ai: DEFAULT_AI_SETTINGS,
};

function createEmptyDoc(): WritingDocument {
  const now = Date.now();
  return {
    id: `doc-${now}-${Math.random().toString(36).slice(2, 7)}`,
    content: '',
    createdAt: now,
    updatedAt: now,
  };
}

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function sanitizeFilename(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48) || 'onlytype-piece'
  );
}

export const App: React.FC = () => {
  const [rawPrefs, setPrefs] = useLocalStorage<UserPreferences>(
    'onlytype_preferences_v1',
    DEFAULT_PREFS
  );
  // Safe merge so existing saved preferences without `ai` upgrade seamlessly
  const prefs = useMemo<UserPreferences>(
    () => ({
      ...DEFAULT_PREFS,
      ...rawPrefs,
      ai: {
        ...DEFAULT_AI_SETTINGS,
        ...(rawPrefs?.ai ?? {}),
      },
    }),
    [rawPrefs]
  );

  const [documents, setDocuments] = useLocalStorage<WritingDocument[]>(
    'onlytype_documents_v1',
    [createEmptyDoc()]
  );
  const [activeDocId, setActiveDocId] = useLocalStorage<string>(
    'onlytype_active_doc_v1',
    ''
  );

  const [entered, setEntered] = useState(false);
  const [uiAwake, setUiAwake] = useState(true);
  const [activePopover, setActivePopover] = useState<PopoverId>(null);
  const [companionTab, setCompanionTab] = useState<CompanionTab>('sense');
  const [draftsOpen, setDraftsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Calm AI states
  const [sensedMood, setSensedMood] = useState<MoodProfile>(MOOD_PROFILES.stillness);
  const [selection, setSelection] = useState<TextSelectionRange | null>(null);
  const [nudgeText, setNudgeText] = useState<string | null>(null);
  const [nudgeLoading, setNudgeLoading] = useState(false);
  const [nudgeHistory, setNudgeHistory] = useState<string[]>([]);
  const [reflectionResult, setReflectionResult] = useState<ReflectionResult | null>(null);
  const [reflectionLoading, setReflectionLoading] = useState(false);
  const [reflectionError, setReflectionError] = useState<string | null>(null);
  const [polishUndoStack, setPolishUndoStack] = useState<PolishUndoEntry[]>([]);
  const [polishNotice, setPolishNotice] = useState<PolishNotice | null>(null);
  const [polishLoading, setPolishLoading] = useState(false);
  const [polishError, setPolishError] = useState<string | null>(null);

  const idleTimerRef = useRef<number | null>(null);
  const lastMousePosRef = useRef<{ x: number; y: number } | null>(null);
  const lastMoodSoundRef = useRef<string>('stillness');

  // Ensure activeDocId points to a valid document
  const activeDoc = useMemo(() => {
    return documents.find((d) => d.id === activeDocId) ?? documents[0];
  }, [documents, activeDocId]);

  useEffect(() => {
    if (!activeDoc && documents.length === 0) {
      const fresh = createEmptyDoc();
      setDocuments([fresh]);
      setActiveDocId(fresh.id);
    } else if (activeDoc && activeDoc.id !== activeDocId) {
      setActiveDocId(activeDoc.id);
    }
  }, [activeDoc, activeDocId, documents.length, setActiveDocId, setDocuments]);

  // Reset transient reflection/polish previews when switching documents
  useEffect(() => {
    setReflectionResult(null);
    setReflectionError(null);
    setPolishUndoStack([]);
    setPolishNotice(null);
    setPolishError(null);
    setSelection(null);
  }, [activeDoc?.id]);

  // Sync audio volumes and keystroke profile
  useEffect(() => {
    ambientEngine.setVolume(prefs.ambientVolume);
    keystrokeEngine.setVolume(prefs.keystrokeVolume);
    keystrokeEngine.setProfile(prefs.keystrokeProfile);
  }, [prefs.ambientVolume, prefs.keystrokeVolume, prefs.keystrokeProfile]);

  // Sync fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const theme = useMemo(() => getThemeById(prefs.theme), [prefs.theme]);
  const fontOption = useMemo(
    () => FONT_OPTIONS.find((f) => f.id === prefs.fontFamily) ?? FONT_OPTIONS[0],
    [prefs.fontFamily]
  );

  // Apply CSS custom properties to document root
  const themeStyle = useMemo(
    () =>
      ({
        '--bg-gradient': theme.bgGradient,
        '--ink-primary': theme.inkPrimary,
        '--ink-muted': theme.inkMuted,
        '--logo-color': theme.logoColor,
        '--surface-glass': theme.surfaceGlass,
        '--surface-solid': theme.surfaceSolid,
        '--border-subtle': theme.borderSubtle,
        '--accent-soft': theme.accentSoft,
        '--caret-color': theme.caretColor,
      }) as React.CSSProperties,
    [theme]
  );

  // 1. Sensory Mood Sensing (debounced ~1.4s while writing)
  const content = activeDoc?.content ?? '';
  useEffect(() => {
    if (!prefs.ai.enabled) return;
    const timer = window.setTimeout(() => {
      const { profile } = senseMood(content);
      setSensedMood(profile);

      if (
        entered &&
        prefs.ai.sensorySound &&
        prefs.ambientTrack !== 'off' &&
        profile.id !== lastMoodSoundRef.current &&
        content.trim().length > 40
      ) {
        lastMoodSoundRef.current = profile.id;
        if (profile.recommendedAmbient !== prefs.ambientTrack) {
          setPrefs((p) => ({
            ...DEFAULT_PREFS,
            ...p,
            ambientTrack: profile.recommendedAmbient,
          }));
          void ambientEngine.setTrack(profile.recommendedAmbient);
        }
      }
    }, 1400);

    return () => window.clearTimeout(timer);
  }, [content, entered, prefs.ai.enabled, prefs.ai.sensorySound, prefs.ambientTrack, setPrefs]);

  // Zen fade: hide UI smoothly while typing, reveal on deliberate mouse move or Escape
  const wakeUi = useCallback(() => {
    setUiAwake(true);
    if (idleTimerRef.current) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
  }, []);

  const handleTypingActivity = useCallback(() => {
    // Clear whisper nudge smoothly when the writer begins typing again
    setNudgeText((prev) => (prev ? null : prev));
    if (activePopover !== null || draftsOpen) return;
    setUiAwake(false);
    if (idleTimerRef.current) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
  }, [activePopover, draftsOpen]);

  // 2. Gentle Nudge handler
  const handleTriggerNudge = useCallback(async () => {
    if (!prefs.ai.enabled || nudgeLoading) return;
    setNudgeLoading(true);
    try {
      const question = await generateNudge(content, prefs.ai, nudgeHistory);
      setNudgeText(question);
      setNudgeHistory((prev) => [...prev.slice(-10), question]);
    } catch (err) {
      setNudgeText(
        err instanceof Error ? err.message : 'Unable to reach AI provider right now.'
      );
    } finally {
      setNudgeLoading(false);
    }
  }, [content, nudgeHistory, nudgeLoading, prefs.ai]);

  useEffect(() => {
    if (!entered) return;

    const onMouseMove = (e: MouseEvent) => {
      const prev = lastMousePosRef.current;
      lastMousePosRef.current = { x: e.clientX, y: e.clientY };
      if (!prev) {
        wakeUi();
        return;
      }
      const dist = Math.hypot(e.clientX - prev.x, e.clientY - prev.y);
      if (dist > 6) {
        wakeUi();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        wakeUi();
        setNudgeText(null);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        if (prefs.ai.enabled) {
          e.preventDefault();
          void handleTriggerNudge();
        }
      }
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [entered, handleTriggerNudge, prefs.ai.enabled, wakeUi]);

  const handleEnterStudio = async (withAudio: boolean) => {
    setEntered(true);
    setUiAwake(true);

    if (withAudio) {
      await ensureAudioReady();
      const targetAmbient: AmbientTrackId =
        prefs.ambientTrack === 'off' ? 'omm-drift' : prefs.ambientTrack;
      const targetKeystroke: KeystrokeProfileId =
        prefs.keystrokeProfile === 'off' ? 'vintage-olivetti' : prefs.keystrokeProfile;

      setPrefs((p) => ({
        ...DEFAULT_PREFS,
        ...p,
        ambientTrack: targetAmbient,
        keystrokeProfile: targetKeystroke,
      }));
      ambientEngine.setVolume(prefs.ambientVolume);
      keystrokeEngine.setVolume(prefs.keystrokeVolume);
      keystrokeEngine.setProfile(targetKeystroke);
      void ambientEngine.setTrack(targetAmbient);
    } else {
      setPrefs((p) => ({
        ...DEFAULT_PREFS,
        ...p,
        ambientTrack: 'off',
        keystrokeProfile: 'off',
      }));
      ambientEngine.stop();
      keystrokeEngine.setProfile('off');
    }
  };

  const updateActiveContent = useCallback(
    (nextContent: string) => {
      if (!activeDoc) return;
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === activeDoc.id
            ? { ...d, content: nextContent, updatedAt: Date.now() }
            : d
        )
      );
    },
    [activeDoc, setDocuments]
  );

  // 3. Quiet Reflection handlers
  const handleTriggerReflection = async () => {
    if (!content.trim() || reflectionLoading) return;
    setReflectionLoading(true);
    setReflectionError(null);
    try {
      const res = await generateReflection(content, prefs.ai);
      setReflectionResult(res);
    } catch (err) {
      setReflectionError(
        err instanceof Error ? err.message : 'Unable to generate reflection.'
      );
    } finally {
      setReflectionLoading(false);
    }
  };

  const handleSaveReflectionToDraft = (res: ReflectionResult, useTitle: boolean) => {
    if (!activeDoc) return;
    setDocuments((prev) =>
      prev.map((d) =>
        d.id === activeDoc.id
          ? {
              ...d,
              customTitle: useTitle ? res.suggestedTitle : d.customTitle,
              tags: res.tags,
              reflection: res.reflection,
              updatedAt: Date.now(),
            }
          : d
      )
    );
  };

  // 4. Post-Writing Polish handlers (direct apply + undoable)
  const handleUndoPolish = useCallback(() => {
    setPolishUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const top = prev[prev.length - 1];
      const remaining = prev.slice(0, -1);
      updateActiveContent(top.beforeContent);
      setSelection(null);
      setPolishNotice({
        summary: 'Restored original text.',
        canUndo: remaining.length > 0,
      });
      return remaining;
    });
  }, [updateActiveContent]);

  // Allow Cmd/Ctrl+Z to undo the most recent AI polish when content hasn't diverged
  useEffect(() => {
    if (!entered || polishUndoStack.length === 0) return;
    const onUndoKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        const top = polishUndoStack[polishUndoStack.length - 1];
        if (top && top.afterContent === content) {
          e.preventDefault();
          handleUndoPolish();
        }
      }
    };
    window.addEventListener('keydown', onUndoKey, true);
    return () => window.removeEventListener('keydown', onUndoKey, true);
  }, [content, entered, handleUndoPolish, polishUndoStack]);

  const handleTriggerPolish = async (
    mode: PolishMode,
    overrideSelection?: TextSelectionRange | null
  ) => {
    const activeSel = overrideSelection !== undefined ? overrideSelection : selection;
    const beforeContent = content;
    const targetText = activeSel ? activeSel.text : beforeContent;
    const rangeStart = activeSel ? activeSel.start : 0;
    const rangeEnd = activeSel ? activeSel.end : beforeContent.length;

    if (!targetText.trim() || polishLoading) return;
    setNudgeText(null);
    setPolishLoading(true);
    setPolishError(null);
    try {
      const { revised, summary } = await polishText(targetText, mode, prefs.ai);
      if (revised !== targetText) {
        const nextContent =
          beforeContent.slice(rangeStart, rangeEnd) === targetText
            ? beforeContent.slice(0, rangeStart) + revised + beforeContent.slice(rangeEnd)
            : revised;

        setPolishUndoStack((prev) => [
          ...prev,
          { beforeContent, afterContent: nextContent, summary, mode },
        ]);
        updateActiveContent(nextContent);
        setSelection(null);
        setPolishNotice({ summary, canUndo: true });
      } else {
        setPolishNotice({ summary, canUndo: polishUndoStack.length > 0 });
      }
    } catch (err) {
      setPolishError(
        err instanceof Error ? err.message : 'Unable to polish right now.'
      );
    } finally {
      setPolishLoading(false);
    }
  };

  const handleQuickPolishSelection = (mode: PolishMode) => {
    if (!selection) return;
    void handleTriggerPolish(mode, selection);
  };

  const handleUpdateAiSettings = (patch: Partial<AiSettings>) => {
    setPrefs((p) => ({
      ...DEFAULT_PREFS,
      ...p,
      ai: {
        ...DEFAULT_AI_SETTINGS,
        ...(p.ai ?? {}),
        ...patch,
      },
    }));
  };

  const handleNewDocument = () => {
    const fresh = createEmptyDoc();
    setDocuments((prev) => [fresh, ...prev]);
    setActiveDocId(fresh.id);
    wakeUi();
  };

  const handleDeleteDocument = (id: string) => {
    setDocuments((prev) => {
      const remaining = prev.filter((d) => d.id !== id);
      if (remaining.length === 0) {
        const fresh = createEmptyDoc();
        setActiveDocId(fresh.id);
        return [fresh];
      }
      if (id === activeDocId) {
        setActiveDocId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const fresh = createEmptyDoc();
      fresh.content = text;
      setDocuments((prev) => [fresh, ...prev]);
      setActiveDocId(fresh.id);
    };
    reader.readAsText(file);
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked by browser policy
    }
  };

  const handleSelectAmbient = (trackId: AmbientTrackId) => {
    setPrefs((p) => ({ ...DEFAULT_PREFS, ...p, ambientTrack: trackId }));
    void ambientEngine.setTrack(trackId);
  };

  const handleSelectKeystroke = (profileId: KeystrokeProfileId) => {
    setPrefs((p) => ({ ...DEFAULT_PREFS, ...p, keystrokeProfile: profileId }));
    keystrokeEngine.setProfile(profileId);
    if (profileId !== 'off') {
      void keystrokeEngine.preview(profileId);
    }
  };

  const wordCount = useMemo(() => {
    const trimmed = content.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [content]);
  const readMinutes = Math.max(1, Math.ceil(wordCount / 220));

  const moodTintGradient =
    theme.mode === 'dark' ? sensedMood.darkTint : sensedMood.lightTint;

  return (
    <div
      className={`app-shell theme-mode-${theme.mode} ${
        theme.chromotherapy ? 'is-chromotherapy' : ''
      }`}
      style={themeStyle}
    >
      <div className="app-backdrop" />
      <div
        className={`mood-tint-layer ${
          prefs.ai.enabled && prefs.ai.sensoryTint ? 'is-active' : ''
        }`}
        style={{ background: moodTintGradient }}
        aria-hidden="true"
      />
      <div className="paper-grain" aria-hidden="true" />
      <AtmosphereCanvas theme={theme} ambientTrack={prefs.ambientTrack} />

      {!entered && <IntroVeil onEnter={handleEnterStudio} />}

      {entered && (
        <>
          <header
            className={`top-brand ${
              uiAwake || activePopover !== null ? 'is-visible' : 'is-hidden'
            }`}
          >
            <OnlyTypeWordmark logoSize={26} />
          </header>

          <Editor
            content={content}
            fontFamilyCss={fontOption.cssFamily}
            fontSize={prefs.fontSize}
            columnWidth={prefs.columnWidth}
            uiAwake={uiAwake || activePopover !== null}
            aiEnabled={prefs.ai.enabled}
            selection={selection}
            onChange={updateActiveContent}
            onTypingActivity={handleTypingActivity}
            onColumnWidthChange={(w) =>
              setPrefs((p) => ({ ...DEFAULT_PREFS, ...p, columnWidth: w }))
            }
            onSelectionChange={setSelection}
            onQuickPolishSelection={handleQuickPolishSelection}
          />

          <NudgeWhisper
            question={nudgeText}
            loading={nudgeLoading}
            onRefresh={() => void handleTriggerNudge()}
            onDismiss={() => setNudgeText(null)}
          />

          <PolishWhisper
            loading={polishLoading}
            notice={polishNotice}
            onUndo={handleUndoPolish}
            onDismiss={() => setPolishNotice(null)}
          />

          <ControlRail
            visible={uiAwake}
            preferences={prefs}
            isFullscreen={isFullscreen}
            activePopover={activePopover}
            companionTab={companionTab}
            sensedMood={sensedMood}
            hasText={content.trim().length > 0}
            selection={selection}
            nudgeText={nudgeText}
            nudgeLoading={nudgeLoading}
            reflectionResult={reflectionResult}
            reflectionLoading={reflectionLoading}
            reflectionError={reflectionError}
            polishNotice={polishNotice}
            canUndoPolish={polishUndoStack.length > 0}
            polishLoading={polishLoading}
            polishError={polishError}
            onSetActivePopover={setActivePopover}
            onSetCompanionTab={setCompanionTab}
            onUpdateAiSettings={handleUpdateAiSettings}
            onTriggerNudge={() => void handleTriggerNudge()}
            onTriggerReflection={() => void handleTriggerReflection()}
            onSaveReflectionToDraft={handleSaveReflectionToDraft}
            onTriggerPolish={(mode) => void handleTriggerPolish(mode)}
            onUndoPolish={handleUndoPolish}
            onSelectTheme={(id: ThemeId) =>
              setPrefs((p) => ({ ...DEFAULT_PREFS, ...p, theme: id }))
            }
            onSelectFont={(id: FontFamilyId) =>
              setPrefs((p) => ({ ...DEFAULT_PREFS, ...p, fontFamily: id }))
            }
            onSelectFontSize={(size: number) =>
              setPrefs((p) => ({ ...DEFAULT_PREFS, ...p, fontSize: size }))
            }
            onSelectAmbient={handleSelectAmbient}
            onAmbientVolume={(vol) =>
              setPrefs((p) => ({ ...DEFAULT_PREFS, ...p, ambientVolume: vol }))
            }
            onSelectKeystroke={handleSelectKeystroke}
            onKeystrokeVolume={(vol) =>
              setPrefs((p) => ({ ...DEFAULT_PREFS, ...p, keystrokeVolume: vol }))
            }
            onToggleFullscreen={handleToggleFullscreen}
            onNewDocument={handleNewDocument}
            onOpenDrafts={() => setDraftsOpen(true)}
            onExportTxt={() => {
              const title = sanitizeFilename(
                activeDoc?.customTitle || deriveDocTitle(content)
              );
              downloadFile(`${title}.txt`, content, 'text/plain;charset=utf-8');
            }}
            onExportMarkdown={() => {
              const title = sanitizeFilename(
                activeDoc?.customTitle || deriveDocTitle(content)
              );
              downloadFile(`${title}.md`, content, 'text/markdown;charset=utf-8');
            }}
            onPrintPdf={() => window.print()}
            onImportFile={handleImportFile}
          />

          <footer
            className={`bottom-whisper ${
              uiAwake || activePopover !== null ? 'is-visible' : 'is-hidden'
            }`}
          >
            <span>
              {wordCount} {wordCount === 1 ? 'word' : 'words'}
            </span>
            <span className="bottom-whisper__dot">·</span>
            <span>{content.length} chars</span>
            {wordCount > 0 && (
              <>
                <span className="bottom-whisper__dot">·</span>
                <span>{readMinutes} min read</span>
              </>
            )}
            <span className="bottom-whisper__dot">·</span>
            <span>Saved locally</span>
          </footer>

          <DraftsDrawer
            open={draftsOpen}
            documents={documents}
            activeDocId={activeDoc?.id ?? ''}
            onClose={() => setDraftsOpen(false)}
            onSelectDoc={(id) => setActiveDocId(id)}
            onCreateDoc={handleNewDocument}
            onDeleteDoc={handleDeleteDocument}
          />
        </>
      )}
    </div>
  );
};

export default App;
