import type { AmbientTrackId } from './audio/ambientEngine';
import type { KeystrokeProfileId } from './audio/keystrokeEngine';

export type ThemeId =
  | 'white-mist'
  | 'chromotherapy'
  | 'warm-parchment'
  | 'nordic-snow'
  | 'coastal-dawn'
  | 'forest-fog'
  | 'midnight-sky'
  | 'obsidian-studio';

export type FontFamilyId =
  | 'eb-garamond'
  | 'lora'
  | 'inter'
  | 'ibm-plex-mono'
  | 'courier-prime';

export type AiProviderId = 'local' | 'openai' | 'gemini';

export type MoodId =
  | 'stillness'
  | 'warmth'
  | 'melancholy'
  | 'nocturne'
  | 'clarity'
  | 'wonder'
  | 'tension';

export type PolishMode = 'typos' | 'rhythm';

export interface AiSettings {
  enabled: boolean;
  provider: AiProviderId;
  apiKey: string;
  baseUrl: string;
  model: string;
  sensoryTint: boolean;
  sensorySound: boolean;
}

export interface PolishUndoEntry {
  beforeContent: string;
  afterContent: string;
  summary: string;
  mode: PolishMode;
}

export interface PolishNotice {
  summary: string;
  canUndo: boolean;
}

export interface ReflectionResult {
  reflection: string;
  suggestedTitle: string;
  tags: string[];
  mood: MoodId;
}

export interface TextSelectionRange {
  text: string;
  start: number;
  end: number;
}

export interface WritingDocument {
  id: string;
  content: string;
  createdAt: number;
  updatedAt: number;
  customTitle?: string;
  tags?: string[];
  reflection?: string;
  syncFilename?: string;
  driveFileId?: string;
}

export type CloudSyncStatus =
  | 'disconnected'
  | 'connecting'
  | 'needs-reauth'
  | 'connected'
  | 'syncing'
  | 'error';

export interface CloudSyncState {
  status: CloudSyncStatus;
  clientId: string;
  userEmail: string | null;
  userName: string | null;
  folderId: string | null;
  folderName: string;
  lastSyncedAt: number | null;
  syncedCount: number;
  error: string | null;
  conflictNotice: string | null;
}

export type Language = 'zh' | 'en';

export interface UserPreferences {
  language: Language;
  theme: ThemeId;
  fontFamily: FontFamilyId;
  fontSize: number;
  columnWidth: number;
  ambientTrack: AmbientTrackId;
  ambientVolume: number;
  keystrokeProfile: KeystrokeProfileId;
  keystrokeVolume: number;
  ai: AiSettings;
}

export interface FontOption {
  id: FontFamilyId;
  label: string;
  category: string;
  cssFamily: string;
}

export const FONT_OPTIONS: FontOption[] = [
  {
    id: 'eb-garamond',
    label: 'EB Garamond',
    category: 'Literary Serif',
    cssFamily: "'EB Garamond', Georgia, serif",
  },
  {
    id: 'lora',
    label: 'Lora',
    category: 'Editorial Serif',
    cssFamily: "'Lora', Georgia, serif",
  },
  {
    id: 'inter',
    label: 'Inter',
    category: 'Clean Sans',
    cssFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
  },
  {
    id: 'ibm-plex-mono',
    label: 'IBM Plex Mono',
    category: 'Modern Mono',
    cssFamily: "'IBM Plex Mono', ui-monospace, monospace",
  },
  {
    id: 'courier-prime',
    label: 'Courier Prime',
    category: 'Typewriter',
    cssFamily: "'Courier Prime', 'Courier New', monospace",
  },
];

export const FONT_SIZES: { label: string; size: number }[] = [
  { label: 'XS', size: 13 },
  { label: 'S', size: 15 },
  { label: 'M', size: 18 },
  { label: 'L', size: 22 },
  { label: 'XL', size: 26 },
];
