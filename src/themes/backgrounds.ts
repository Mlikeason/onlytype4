import type { ThemeId } from '../types';

export type ParticleKind = 'mist' | 'snow' | 'stars' | 'none';

export interface AtmosphereTheme {
  id: ThemeId;
  name: string;
  tagline: string;
  mode: 'light' | 'dark';
  swatch: string;
  bgGradient: string;
  inkPrimary: string;
  inkMuted: string;
  logoColor: string;
  surfaceGlass: string;
  surfaceSolid: string;
  borderSubtle: string;
  accentSoft: string;
  caretColor: string;
  particles: ParticleKind;
  particleColor: string;
  chromotherapy?: boolean;
}

export const THEMES: AtmosphereTheme[] = [
  {
    id: 'white-mist',
    name: 'White Mist',
    tagline: 'Signature pale pearl horizon',
    mode: 'light',
    swatch: 'linear-gradient(155deg, #f4f6f7 0%, #dfe5e9 100%)',
    bgGradient: 'radial-gradient(ellipse at 50% 25%, #f7f8f9 0%, #e9edf0 55%, #dce2e7 100%)',
    inkPrimary: '#2a2f35',
    inkMuted: 'rgba(42, 47, 53, 0.44)',
    logoColor: 'rgba(88, 96, 108, 0.42)',
    surfaceGlass: 'rgba(255, 255, 255, 0.68)',
    surfaceSolid: 'rgba(250, 251, 252, 0.94)',
    borderSubtle: 'rgba(42, 47, 53, 0.11)',
    accentSoft: 'rgba(42, 47, 53, 0.08)',
    caretColor: '#4e5865',
    particles: 'mist',
    particleColor: 'rgba(255, 255, 255, 0.72)',
  },
  {
    id: 'chromotherapy',
    name: 'Chromotherapy',
    tagline: 'Slow color-healing drift',
    mode: 'light',
    swatch: 'linear-gradient(145deg, #e2ebf2 0%, #ebe3ea 52%, #e0ece7 100%)',
    bgGradient: 'linear-gradient(135deg, #e4edf2 0%, #ece4ec 50%, #e1ece7 100%)',
    inkPrimary: '#2c3038',
    inkMuted: 'rgba(44, 48, 56, 0.44)',
    logoColor: 'rgba(92, 96, 108, 0.4)',
    surfaceGlass: 'rgba(255, 255, 255, 0.62)',
    surfaceSolid: 'rgba(252, 252, 253, 0.93)',
    borderSubtle: 'rgba(44, 48, 56, 0.1)',
    accentSoft: 'rgba(44, 48, 56, 0.08)',
    caretColor: '#525967',
    particles: 'mist',
    particleColor: 'rgba(255, 255, 255, 0.65)',
    chromotherapy: true,
  },
  {
    id: 'warm-parchment',
    name: 'Warm Parchment',
    tagline: 'Soft cotton paper warmth',
    mode: 'light',
    swatch: 'linear-gradient(155deg, #f7f2e8 0%, #eadfcd 100%)',
    bgGradient: 'radial-gradient(ellipse at 50% 30%, #f8f4eb 0%, #efe7d8 60%, #e5dac7 100%)',
    inkPrimary: '#362f28',
    inkMuted: 'rgba(54, 47, 40, 0.45)',
    logoColor: 'rgba(110, 96, 80, 0.4)',
    surfaceGlass: 'rgba(252, 248, 240, 0.72)',
    surfaceSolid: 'rgba(250, 245, 236, 0.95)',
    borderSubtle: 'rgba(54, 47, 40, 0.11)',
    accentSoft: 'rgba(54, 47, 40, 0.07)',
    caretColor: '#6d5c4c',
    particles: 'none',
    particleColor: 'rgba(255, 255, 255, 0.4)',
  },
  {
    id: 'nordic-snow',
    name: 'Nordic Snow',
    tagline: 'Quiet alpine snowfall',
    mode: 'light',
    swatch: 'linear-gradient(160deg, #eef3f8 0%, #cfdbe6 100%)',
    bgGradient: 'linear-gradient(180deg, #eff4f9 0%, #dde6ef 58%, #cfdbe7 100%)',
    inkPrimary: '#24303c',
    inkMuted: 'rgba(36, 48, 60, 0.44)',
    logoColor: 'rgba(72, 92, 112, 0.4)',
    surfaceGlass: 'rgba(248, 251, 255, 0.68)',
    surfaceSolid: 'rgba(246, 250, 254, 0.94)',
    borderSubtle: 'rgba(36, 48, 60, 0.11)',
    accentSoft: 'rgba(36, 48, 60, 0.07)',
    caretColor: '#486077',
    particles: 'snow',
    particleColor: 'rgba(255, 255, 255, 0.85)',
  },
  {
    id: 'coastal-dawn',
    name: 'Coastal Dawn',
    tagline: 'Pale horizon & seafoam mist',
    mode: 'light',
    swatch: 'linear-gradient(170deg, #f3e8e2 0%, #dce4e6 55%, #cdd9dc 100%)',
    bgGradient: 'linear-gradient(175deg, #f3e9e2 0%, #e2e6e7 48%, #cfd9dc 100%)',
    inkPrimary: '#2d3338',
    inkMuted: 'rgba(45, 51, 56, 0.44)',
    logoColor: 'rgba(92, 98, 104, 0.4)',
    surfaceGlass: 'rgba(252, 249, 247, 0.66)',
    surfaceSolid: 'rgba(249, 247, 245, 0.94)',
    borderSubtle: 'rgba(45, 51, 56, 0.11)',
    accentSoft: 'rgba(45, 51, 56, 0.07)',
    caretColor: '#5c666d',
    particles: 'mist',
    particleColor: 'rgba(255, 252, 248, 0.58)',
  },
  {
    id: 'forest-fog',
    name: 'Forest Fog',
    tagline: 'Muted sage & stillness',
    mode: 'light',
    swatch: 'linear-gradient(160deg, #e7ede8 0%, #ced9d1 100%)',
    bgGradient: 'radial-gradient(ellipse at 50% 25%, #ebf0ec 0%, #dce5de 55%, #cdd8cf 100%)',
    inkPrimary: '#253129',
    inkMuted: 'rgba(37, 49, 41, 0.45)',
    logoColor: 'rgba(72, 92, 78, 0.4)',
    surfaceGlass: 'rgba(246, 250, 247, 0.68)',
    surfaceSolid: 'rgba(244, 248, 245, 0.94)',
    borderSubtle: 'rgba(37, 49, 41, 0.11)',
    accentSoft: 'rgba(37, 49, 41, 0.08)',
    caretColor: '#4b6152',
    particles: 'mist',
    particleColor: 'rgba(255, 255, 255, 0.56)',
  },
  {
    id: 'midnight-sky',
    name: 'Midnight Sky',
    tagline: 'Deep indigo & distant stars',
    mode: 'dark',
    swatch: 'linear-gradient(160deg, #131824 0%, #1d2536 100%)',
    bgGradient: 'radial-gradient(ellipse at 50% 20%, #1b2232 0%, #131824 60%, #0d111a 100%)',
    inkPrimary: '#e4e7ed',
    inkMuted: 'rgba(228, 231, 237, 0.44)',
    logoColor: 'rgba(218, 224, 236, 0.36)',
    surfaceGlass: 'rgba(24, 30, 44, 0.72)',
    surfaceSolid: 'rgba(22, 28, 40, 0.95)',
    borderSubtle: 'rgba(228, 231, 237, 0.12)',
    accentSoft: 'rgba(228, 231, 237, 0.09)',
    caretColor: '#a8b7d4',
    particles: 'stars',
    particleColor: 'rgba(232, 238, 252, 0.78)',
  },
  {
    id: 'obsidian-studio',
    name: 'Obsidian Studio',
    tagline: 'Quiet matte charcoal night',
    mode: 'dark',
    swatch: 'linear-gradient(160deg, #1d1e20 0%, #121315 100%)',
    bgGradient: 'radial-gradient(ellipse at 50% 28%, #222326 0%, #17181a 62%, #111214 100%)',
    inkPrimary: '#e5e3de',
    inkMuted: 'rgba(229, 227, 222, 0.42)',
    logoColor: 'rgba(224, 222, 216, 0.34)',
    surfaceGlass: 'rgba(32, 33, 37, 0.76)',
    surfaceSolid: 'rgba(28, 29, 32, 0.96)',
    borderSubtle: 'rgba(229, 227, 222, 0.11)',
    accentSoft: 'rgba(229, 227, 222, 0.08)',
    caretColor: '#b9b5ab',
    particles: 'none',
    particleColor: 'rgba(255, 255, 255, 0.3)',
  },
];

export function getThemeById(id: ThemeId): AtmosphereTheme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}
