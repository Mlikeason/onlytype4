import React, { useEffect, useRef } from 'react';
import { keystrokeEngine, type KeyKind } from '../audio/keystrokeEngine';
import { STRINGS } from '../i18n';
import type { Language, PolishMode, TextSelectionRange } from '../types';
import { IconFeather, IconSpark } from './Icons';

interface EditorProps {
  lang: Language;
  content: string;
  fontFamilyCss: string;
  fontSize: number;
  columnWidth: number;
  uiAwake: boolean;
  aiEnabled: boolean;
  selection: TextSelectionRange | null;
  onChange: (value: string) => void;
  onTypingActivity: () => void;
  onColumnWidthChange: (width: number) => void;
  onSelectionChange: (selection: TextSelectionRange | null) => void;
  onQuickPolishSelection: (mode: PolishMode) => void;
}

const IGNORED_KEYS = new Set([
  'Shift',
  'Control',
  'Alt',
  'Meta',
  'CapsLock',
  'Escape',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
  'PageUp',
  'PageDown',
  'F1',
  'F2',
  'F3',
  'F4',
  'F5',
  'F6',
  'F7',
  'F8',
  'F9',
  'F10',
  'F11',
  'F12',
]);

export const Editor: React.FC<EditorProps> = ({
  lang,
  content,
  fontFamilyCss,
  fontSize,
  columnWidth,
  uiAwake,
  aiEnabled,
  selection,
  onChange,
  onTypingActivity,
  onColumnWidthChange,
  onSelectionChange,
  onQuickPolishSelection,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const dragStateRef = useRef<{ startX: number; startWidth: number } | null>(null);
  const t = STRINGS[lang].editor;

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.focus({ preventScroll: true });
  }, []);

  const syncSelection = () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    if (end > start && end - start >= 4) {
      onSelectionChange({
        text: el.value.slice(start, end),
        start,
        end,
      });
    } else if (selection !== null) {
      onSelectionChange(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = content.slice(0, start) + '    ' + content.slice(end);
      onChange(next);
      onTypingActivity();
      onSelectionChange(null);
      void keystrokeEngine.play('char');
      window.requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 4;
      });
      return;
    }

    if (e.metaKey || e.ctrlKey || e.altKey || IGNORED_KEYS.has(e.key)) {
      return;
    }

    onTypingActivity();
    if (selection !== null) {
      onSelectionChange(null);
    }

    let kind: KeyKind = 'char';
    if (e.key === ' ') kind = 'space';
    else if (e.key === 'Enter') kind = 'enter';
    else if (e.key === 'Backspace' || e.key === 'Delete') kind = 'backspace';

    void keystrokeEngine.play(kind);
  };

  const startResize = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragStateRef.current = { startX: e.clientX, startWidth: columnWidth };

    const onMove = (ev: MouseEvent) => {
      if (!dragStateRef.current) return;
      const delta = (ev.clientX - dragStateRef.current.startX) * 2;
      const clamped = Math.max(460, Math.min(960, Math.round(dragStateRef.current.startWidth + delta)));
      onColumnWidthChange(clamped);
    };

    const onUp = () => {
      dragStateRef.current = null;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <main className="editor-stage">
      <div
        className={`editor-frame ${uiAwake ? 'is-awake' : ''}`}
        style={{ maxWidth: `${columnWidth}px` }}
      >
        <svg className="editor-frame__border" aria-hidden="true">
          <rect
            width="100%"
            height="100%"
            rx="10"
            ry="10"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeDasharray="0.2 9"
          />
        </svg>

        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => {
            onChange(e.target.value);
            onTypingActivity();
          }}
          onKeyDown={handleKeyDown}
          onSelect={syncSelection}
          onMouseUp={syncSelection}
          onKeyUp={(e) => {
            if (e.shiftKey) syncSelection();
          }}
          placeholder={t.placeholder}
          spellCheck={false}
          aria-label="Writing canvas"
          className="editor-textarea"
          style={{
            fontFamily: fontFamilyCss,
            fontSize: `${fontSize}px`,
          }}
        />

        {aiEnabled && selection && uiAwake && (
          <div
            className="selection-polish-bar"
            onMouseDown={(e) => e.preventDefault()}
            role="toolbar"
            aria-label={t.polishRhythm}
          >
            <button
              type="button"
              className="selection-polish-btn"
              onClick={() => onQuickPolishSelection('typos')}
            >
              <IconFeather size={12} />
              <span>{t.fixTypos}</span>
            </button>
            <span className="selection-polish-sep" />
            <button
              type="button"
              className="selection-polish-btn"
              onClick={() => onQuickPolishSelection('rhythm')}
            >
              <IconSpark size={12} />
              <span>{t.polishRhythm}</span>
            </button>
          </div>
        )}

        <div
          className="editor-resize-handle"
          onMouseDown={startResize}
          title={t.resizeTitle}
          aria-hidden="true"
        />
      </div>
    </main>
  );
};
