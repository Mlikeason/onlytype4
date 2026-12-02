import React, { useState } from 'react';
import { fetchGeminiModels, type MoodProfile } from '../ai/calmAiEngine';
import { STRINGS } from '../i18n';
import type {
  AiProviderId,
  AiSettings,
  Language,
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
  lang: Language;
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
  lang,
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

  const rootStrings = STRINGS[lang];
  const t = rootStrings.companion;
  const moodDisplay = rootStrings.moods[sensedMood.id];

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
        setFetchModelsError(
          lang === 'zh'
            ? '当前 API Key 下没有可用模型。'
            : 'No generateContent Gemini models returned for this key.'
        );
      } else {
        setFetchedModels(list);
        if (!aiSettings.model.trim()) {
          onUpdateAiSettings({ model: list[0] });
        }
      }
    } catch (err) {
      setFetchModelsError(
        err instanceof Error
          ? err.message
          : lang === 'zh'
            ? '无法拉取模型列表。'
            : 'Unable to fetch Gemini models.'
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
          {t.title}
        </span>
        <div className="companion-header-actions">
          <button
            type="button"
            className={`companion-icon-btn ${showEngineConfig ? 'is-active' : ''}`}
            title={t.settingsAria}
            aria-label={t.settingsAria}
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
            <span>{aiSettings.enabled ? t.active : t.pureMode}</span>
          </button>
        </div>
      </div>

      {showEngineConfig ? (
        <div className="companion-engine-box">
          <p className="companion-hint">{t.engineHint}</p>
          <div className="engine-pills">
            {(['local', 'openai', 'gemini'] as AiProviderId[]).map((pid) => (
              <button
                key={pid}
                type="button"
                className={`engine-pill ${aiSettings.provider === pid ? 'is-active' : ''}`}
                onClick={() => handleSwitchProvider(pid)}
              >
                {t.providers[pid]}
              </button>
            ))}
          </div>

          {aiSettings.provider !== 'local' && (
            <div className="engine-fields">
              <label className="engine-field">
                <span>{t.apiKey}</span>
                <input
                  type="password"
                  value={aiSettings.apiKey}
                  placeholder={aiSettings.provider === 'gemini' ? 'AIza...' : 'sk-...'}
                  onChange={(e) => onUpdateAiSettings({ apiKey: e.target.value })}
                />
              </label>
              {aiSettings.provider === 'openai' && (
                <label className="engine-field">
                  <span>{t.baseUrl}</span>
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
                  <span>{t.model}</span>
                  {aiSettings.provider === 'gemini' && (
                    <button
                      type="button"
                      className="engine-fetch-btn"
                      disabled={!aiSettings.apiKey.trim() || fetchingModels}
                      onClick={() => void handleFetchGeminiModels()}
                    >
                      {fetchingModels ? t.fetching : t.fetchModels}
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
                  ? t.privacyGemini
                  : t.privacyDefault}
              </p>
            </div>
          )}

          <button
            type="button"
            className="companion-back-btn"
            onClick={() => setShowEngineConfig(false)}
          >
            {t.done}
          </button>
        </div>
      ) : !aiSettings.enabled ? (
        <div className="companion-pure-empty">
          <p className="companion-hint">
            <strong>{t.pureEmptyPrefix}</strong> {t.pureEmptyBody}
          </p>
          <button
            type="button"
            className="companion-action-btn"
            onClick={() => onUpdateAiSettings({ enabled: true })}
          >
            {t.wakeBtn}
          </button>
        </div>
      ) : (
        <>
          <div className="companion-tabs" role="tablist">
            {(['sense', 'nudge', 'reader', 'polish'] as CompanionTab[]).map((tabId) => (
              <button
                key={tabId}
                type="button"
                role="tab"
                aria-selected={activeTab === tabId}
                className={`companion-tab ${activeTab === tabId ? 'is-active' : ''}`}
                onClick={() => onTabChange(tabId)}
              >
                {t.tabs[tabId]}
              </button>
            ))}
          </div>

          {activeTab === 'sense' && (
            <div className="companion-body">
              <div className="mood-badge">
                <span
                  className="mood-badge__orb"
                  style={{ background: sensedMood.orbColor }}
                />
                <div className="mood-badge__info">
                  <span className="mood-badge__label">{moodDisplay.label}</span>
                  <span className="mood-badge__desc">{moodDisplay.description}</span>
                </div>
              </div>

              <label className="companion-switch-row">
                <div>
                  <span className="companion-switch-row__title">{t.moodTintTitle}</span>
                  <span className="companion-switch-row__sub">{t.moodTintSub}</span>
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
                  <span className="companion-switch-row__title">{t.soundDriftTitle}</span>
                  <span className="companion-switch-row__sub">
                    {ambientActive ? t.soundDriftActiveSub : t.soundDriftInactiveSub}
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
              <p className="companion-hint">{t.nudgeHint}</p>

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
                    ? t.nudgeListening
                    : nudgeText
                      ? t.nudgeAnother
                      : t.nudgeOffer}
                </span>
              </button>
              <span className="companion-shortcut-note">{t.nudgeShortcut}</span>
            </div>
          )}

          {activeTab === 'reader' && (
            <div className="companion-body">
              <p className="companion-hint">{t.readerHint}</p>

              <button
                type="button"
                className="companion-action-btn"
                disabled={!hasText || reflectionLoading}
                onClick={onTriggerReflection}
              >
                <IconBook size={14} />
                <span>
                  {reflectionLoading
                    ? t.readerReading
                    : reflectionResult
                      ? t.readerAgain
                      : t.readerBtn}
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
                      {t.readerTitleLabel}{' '}
                      <strong>{reflectionResult.suggestedTitle}</strong>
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
                          <IconCheck size={12} /> {t.saved}
                        </>
                      ) : (
                        t.useTitleTags
                      )}
                    </button>
                    <button
                      type="button"
                      className="companion-mini-btn companion-mini-btn--ghost"
                      onClick={() => handleSaveMeta(false)}
                    >
                      {t.saveTagsOnly}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'polish' && (
            <div className="companion-body">
              <p className="companion-hint">
                {t.polishTargetLabel}{' '}
                <strong>
                  {selection
                    ? t.polishTargetSelection(selection.text.length)
                    : t.polishTargetWhole}
                </strong>
                {t.polishPreservesVoice}
              </p>

              <div className="polish-btn-row">
                <button
                  type="button"
                  className="companion-action-btn"
                  disabled={!hasText || polishLoading}
                  onClick={() => onTriggerPolish('typos')}
                >
                  <IconFeather size={13} />
                  <span>{t.fixTypos}</span>
                </button>
                <button
                  type="button"
                  className="companion-action-btn"
                  disabled={!hasText || polishLoading}
                  onClick={() => onTriggerPolish('rhythm')}
                >
                  <IconSpark size={13} />
                  <span>{t.polishRhythm}</span>
                </button>
              </div>

              {polishLoading && (
                <p className="companion-hint">{t.refining}</p>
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
                        <span>{t.undoLastEdit}</span>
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
