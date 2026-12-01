import React, { useState } from 'react';
import { fetchGeminiModels, type MoodProfile } from '../ai/calmAiEngine';
import type {
  AiProviderId,
  AiSettings,
  PolishMode,
  PolishNotice,
  ReflectionResult,
  TextSelectionRange,
} from '../types';
import {
  IconBook,
  IconCheck,
  IconCompass,
  IconFeather,
  IconSliders,
  IconSpark,
  IconUndo,
} from './Icons';

export type CompanionTab = 'sense' | 'nudge' | 'reader' | 'polish';

const GEMINI_DEFAULT_PRESETS = ['gemini-3.8-flash', 'gemini-3.8-pro'];
const OPENAI_DEFAULT_PRESETS = ['gpt-4o-mini', 'gpt-4o'];

interface QuietCompanionPopoverProps {
  activeTab: CompanionTab;
  onTabChange: (tab: CompanionTab) => void;
  aiSettings: AiSettings;
  onUpdateAiSettings: (patch: Partial<AiSettings>) => void;
  sensedMood: MoodProfile;
  ambientActive: boolean;
  hasText: boolean;
  selection: TextSelectionRange | null;
  nudgeText: string | null;
  nudgeLoading: boolean;
  onTriggerNudge: () => void;
  reflectionResult: ReflectionResult | null;
  reflectionLoading: boolean;
  reflectionError: string | null;
  onTriggerReflection: () => void;
  onSaveReflectionToDraft: (res: ReflectionResult, useTitle: boolean) => void;
  polishNotice: PolishNotice | null;
  canUndoPolish: boolean;
  polishLoading: boolean;
  polishError: string | null;
  onTriggerPolish: (mode: PolishMode) => void;
  onUndoPolish: () => void;
}

export const QuietCompanionPopover: React.FC<QuietCompanionPopoverProps> = ({
  activeTab,
  onTabChange,
  aiSettings,
  onUpdateAiSettings,
  sensedMood,
  ambientActive,
  hasText,
  selection,
  nudgeText,
  nudgeLoading,
  onTriggerNudge,
  reflectionResult,
  reflectionLoading,
  reflectionError,
  onTriggerReflection,
  onSaveReflectionToDraft,
  polishNotice,
  canUndoPolish,
  polishLoading,
  polishError,
  onTriggerPolish,
  onUndoPolish,
}) => {
  const [showEngineConfig, setShowEngineConfig] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [fetchedModels, setFetchedModels] = useState<string[] | null>(null);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [fetchModelsError, setFetchModelsError] = useState<string | null>(null);

  const handleSwitchProvider = (pid: AiProviderId) => {
    setFetchModelsError(null);
    const currentModel = aiSettings.model.trim();
    const clearIncompatible =
      (pid === 'gemini' && currentModel.startsWith('gpt-')) ||
      (pid === 'openai' && currentModel.toLowerCase().startsWith('gemini'));
    onUpdateAiSettings({
      provider: pid,
      ...(clearIncompatible ? { model: '' } : {}),
    });
  };

  const handleFetchGeminiModels = async () => {
    setFetchingModels(true);
    setFetchModelsError(null);
    try {
      const list = await fetchGeminiModels(aiSettings.apiKey);
      if (list.length === 0) {
        setFetchModelsError('No generateContent Gemini models returned for this key.');
      } else {
        setFetchedModels(list);
        if (!aiSettings.model.trim()) {
          onUpdateAiSettings({ model: list[0] });
        }
      }
    } catch (err) {
      setFetchModelsError(
        err instanceof Error ? err.message : 'Unable to fetch Gemini models.'
      );
    } finally {
      setFetchingModels(false);
    }
  };

  const activePresets =
    aiSettings.provider === 'gemini'
      ? fetchedModels && fetchedModels.length > 0
        ? fetchedModels.slice(0, 6)
        : GEMINI_DEFAULT_PRESETS
      : OPENAI_DEFAULT_PRESETS;

  const handleSaveMeta = (useTitle: boolean) => {
    if (!reflectionResult) return;
    onSaveReflectionToDraft(reflectionResult, useTitle);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="popover-section companion-panel">
      <div className="popover-header">
        <span className="popover-title companion-title">
          <IconSpark size={13} />
          Quiet Companion
        </span>
        <div className="companion-header-actions">
          <button
            type="button"
            className={`companion-icon-btn ${showEngineConfig ? 'is-active' : ''}`}
            title="AI Engine settings"
            aria-label="AI Engine settings"
            onClick={() => setShowEngineConfig((v) => !v)}
          >
            <IconSliders size={13} />
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={aiSettings.enabled}
            className={`companion-toggle ${aiSettings.enabled ? 'is-on' : ''}`}
            onClick={() => onUpdateAiSettings({ enabled: !aiSettings.enabled })}
          >
            <span>{aiSettings.enabled ? 'Active' : 'Pure Mode'}</span>
          </button>
        </div>
      </div>

      {showEngineConfig ? (
        <div className="companion-engine-box">
          <p className="companion-hint">
            Works locally with zero setup, or connect your own key for deeper nuance.
          </p>
          <div className="engine-pills">
            {(['local', 'openai', 'gemini'] as AiProviderId[]).map((pid) => (
              <button
                key={pid}
                type="button"
                className={`engine-pill ${aiSettings.provider === pid ? 'is-active' : ''}`}
                onClick={() => handleSwitchProvider(pid)}
              >
                {pid === 'local' ? 'Local' : pid === 'openai' ? 'OpenAI' : 'Gemini'}
              </button>
            ))}
          </div>

          {aiSettings.provider !== 'local' && (
            <div className="engine-fields">
              <label className="engine-field">
                <span>API Key</span>
                <input
                  type="password"
                  value={aiSettings.apiKey}
                  placeholder={aiSettings.provider === 'gemini' ? 'AIza...' : 'sk-...'}
                  onChange={(e) => onUpdateAiSettings({ apiKey: e.target.value })}
                />
              </label>
              {aiSettings.provider === 'openai' && (
                <label className="engine-field">
                  <span>Base URL</span>
                  <input
                    type="text"
                    value={aiSettings.baseUrl}
                    placeholder="https://api.openai.com/v1"
                    onChange={(e) => onUpdateAiSettings({ baseUrl: e.target.value })}
                  />
                </label>
              )}
              <label className="engine-field">
                <div className="engine-field-header">
                  <span>Model</span>
                  {aiSettings.provider === 'gemini' && (
                    <button
                      type="button"
                      className="engine-fetch-btn"
                      disabled={!aiSettings.apiKey.trim() || fetchingModels}
                      onClick={() => void handleFetchGeminiModels()}
                    >
                      {fetchingModels ? 'Fetching...' : 'Fetch models'}
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={aiSettings.model}
                  placeholder={
                    aiSettings.provider === 'gemini' ? 'gemini-3.8-flash' : 'gpt-4o-mini'
                  }
                  onChange={(e) => onUpdateAiSettings({ model: e.target.value })}
                />
              </label>
              <div className="model-presets" aria-label="Model presets">
                {activePresets.map((preset) => {
                  const selected =
                    aiSettings.model.trim().toLowerCase() === preset.toLowerCase();
                  return (
                    <button
                      key={preset}
                      type="button"
                      className={`model-preset-chip ${selected ? 'is-active' : ''}`}
                      onClick={() => onUpdateAiSettings({ model: preset })}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
              {fetchModelsError && (
                <p className="companion-error">{fetchModelsError}</p>
              )}
              <p className="companion-privacy-note">
                {aiSettings.provider === 'gemini'
                  ? 'Use a lowercase API model ID (e.g. gemini-3.8-flash). Stored only locally.'
                  : "Stored only in this browser's local storage."}
              </p>
            </div>
          )}

          <button
            type="button"
            className="companion-back-btn"
            onClick={() => setShowEngineConfig(false)}
          >
            Done
          </button>
        </div>
      ) : !aiSettings.enabled ? (
        <div className="companion-pure-empty">
          <p className="companion-hint">
            <strong>Pure Mode</strong> is on. All AI sensing, prompts, and polish tools are completely asleep—just you and the keyboard.
          </p>
          <button
            type="button"
            className="companion-action-btn"
            onClick={() => onUpdateAiSettings({ enabled: true })}
          >
            Wake Quiet Companion
          </button>
        </div>
      ) : (
        <>
          <div className="companion-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'sense'}
              className={`companion-tab ${activeTab === 'sense' ? 'is-active' : ''}`}
              onClick={() => onTabChange('sense')}
            >
              Sense
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'nudge'}
              className={`companion-tab ${activeTab === 'nudge' ? 'is-active' : ''}`}
              onClick={() => onTabChange('nudge')}
            >
              Nudge
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'reader'}
              className={`companion-tab ${activeTab === 'reader' ? 'is-active' : ''}`}
              onClick={() => onTabChange('reader')}
            >
              Reader
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'polish'}
              className={`companion-tab ${activeTab === 'polish' ? 'is-active' : ''}`}
              onClick={() => onTabChange('polish')}
            >
              Polish
            </button>
          </div>

          {activeTab === 'sense' && (
            <div className="companion-body">
              <div className="mood-badge">
                <span
                  className="mood-badge__orb"
                  style={{ background: sensedMood.orbColor }}
                />
                <div className="mood-badge__info">
                  <span className="mood-badge__label">{sensedMood.label}</span>
                  <span className="mood-badge__desc">{sensedMood.description}</span>
                </div>
              </div>

              <label className="companion-switch-row">
                <div>
                  <span className="companion-switch-row__title">Mood-reactive wash</span>
                  <span className="companion-switch-row__sub">
                    Subtly shifts background color temperature
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={aiSettings.sensoryTint}
                  onChange={(e) =>
                    onUpdateAiSettings({ sensoryTint: e.target.checked })
                  }
                />
              </label>

              <label className="companion-switch-row">
                <div>
                  <span className="companion-switch-row__title">Gentle sound drift</span>
                  <span className="companion-switch-row__sub">
                    {ambientActive
                      ? 'Crossfades ambient audio to match tone'
                      : 'Turn on ambient sound to enable drift'}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={aiSettings.sensorySound}
                  onChange={(e) =>
                    onUpdateAiSettings({ sensorySound: e.target.checked })
                  }
                />
              </label>
            </div>
          )}

          {activeTab === 'nudge' && (
            <div className="companion-body">
              <p className="companion-hint">
                When you stall, receive one quiet question—never ghostwritten text.
              </p>

              {nudgeText && (
                <div className="reader-card">
                  <p className="reader-card__text">&ldquo;{nudgeText}&rdquo;</p>
                </div>
              )}

              <button
                type="button"
                className="companion-action-btn"
                disabled={nudgeLoading}
                onClick={onTriggerNudge}
              >
                <IconCompass size={14} />
                <span>
                  {nudgeLoading
                    ? 'Listening...'
                    : nudgeText
                      ? 'Another question'
                      : 'Offer a quiet question'}
                </span>
              </button>
              <span className="companion-shortcut-note">Shortcut: ⌘J / Ctrl+J</span>
            </div>
          )}

          {activeTab === 'reader' && (
            <div className="companion-body">
              <p className="companion-hint">
                An unhurried reader when you finish—reflecting what you wrote without judgment.
              </p>

              <button
                type="button"
                className="companion-action-btn"
                disabled={!hasText || reflectionLoading}
                onClick={onTriggerReflection}
              >
                <IconBook size={14} />
                <span>
                  {reflectionLoading
                    ? 'Reading quietly...'
                    : reflectionResult
                      ? 'Read again'
                      : 'Read my piece'}
                </span>
              </button>

              {reflectionError && (
                <p className="companion-error">{reflectionError}</p>
              )}

              {reflectionResult && (
                <div className="reader-card">
                  <p className="reader-card__text">{reflectionResult.reflection}</p>
                  <div className="reader-card__meta">
                    <span className="reader-card__title-label">
                      Title: <strong>{reflectionResult.suggestedTitle}</strong>
                    </span>
                    <div className="reader-card__tags">
                      {reflectionResult.tags.map((tag) => (
                        <span key={tag} className="tag-chip">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="reader-card__actions">
                    <button
                      type="button"
                      className="companion-mini-btn"
                      onClick={() => handleSaveMeta(true)}
                    >
                      {savedNotice ? (
                        <>
                          <IconCheck size={12} /> Saved
                        </>
                      ) : (
                        'Use title & tags'
                      )}
                    </button>
                    <button
                      type="button"
                      className="companion-mini-btn companion-mini-btn--ghost"
                      onClick={() => handleSaveMeta(false)}
                    >
                      Save tags only
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'polish' && (
            <div className="companion-body">
              <p className="companion-hint">
                Target:{' '}
                <strong>
                  {selection ? `Selected text (${selection.text.length} chars)` : 'Whole piece'}
                </strong>
                . Preserves your voice.
              </p>

              <div className="polish-btn-row">
                <button
                  type="button"
                  className="companion-action-btn"
                  disabled={!hasText || polishLoading}
                  onClick={() => onTriggerPolish('typos')}
                >
                  <IconFeather size={13} />
                  <span>Fix typos</span>
                </button>
                <button
                  type="button"
                  className="companion-action-btn"
                  disabled={!hasText || polishLoading}
                  onClick={() => onTriggerPolish('rhythm')}
                >
                  <IconSpark size={13} />
                  <span>Polish rhythm</span>
                </button>
              </div>

              {polishLoading && (
                <p className="companion-hint">Refining gently on the page...</p>
              )}
              {polishError && <p className="companion-error">{polishError}</p>}

              {(polishNotice || canUndoPolish) && (
                <div className="polish-preview">
                  {polishNotice && (
                    <span className="polish-preview__summary">
                      {polishNotice.summary}
                    </span>
                  )}
                  {canUndoPolish && (
                    <div className="reader-card__actions">
                      <button
                        type="button"
                        className="companion-mini-btn"
                        onClick={onUndoPolish}
                      >
                        <IconUndo size={12} />
                        <span>Undo last edit</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
