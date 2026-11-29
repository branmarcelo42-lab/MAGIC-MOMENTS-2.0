import type { CSSProperties } from 'react';
import type { TKey } from '../i18n/translations';
import type { ThemeId } from '../types';

export interface CardTheme {
  id: ThemeId;
  nameKey: TKey;
  /** Background gradient stops, lightest last. */
  bg: [string, string, string];
  ink: string;
  soft: string;
  accent: string;
  accentSoft: string;
  panel: string;
  pattern: 'bloom' | 'petals' | 'leaves' | 'stars' | 'rays' | 'flakes';
  display: 'serif' | 'script';
}

export const THEMES: Record<ThemeId, CardTheme> = {
  'midnight-bloom': {
    id: 'midnight-bloom',
    nameKey: 'theme.midnight-bloom',
    bg: ['#150B30', '#2E1A5E', '#3D2478'],
    ink: '#FFF3D9',
    soft: '#CDBEF1',
    accent: '#F5C86B',
    accentSoft: 'rgba(245, 200, 107, 0.20)',
    panel: 'rgba(19, 10, 40, 0.35)',
    pattern: 'bloom',
    display: 'serif',
  },
  'rose-letters': {
    id: 'rose-letters',
    nameKey: 'theme.rose-letters',
    bg: ['#FFF3F5', '#FFE1E8', '#F7C6D4'],
    ink: '#57202F',
    soft: '#8C4B5D',
    accent: '#C8445F',
    accentSoft: 'rgba(200, 68, 95, 0.14)',
    panel: 'rgba(255, 255, 255, 0.45)',
    pattern: 'petals',
    display: 'serif',
  },
  evergreen: {
    id: 'evergreen',
    nameKey: 'theme.evergreen',
    bg: ['#0D271F', '#1A4034', '#245745'],
    ink: '#F7EFD9',
    soft: '#B0CBB6',
    accent: '#E2BC72',
    accentSoft: 'rgba(226, 188, 114, 0.20)',
    panel: 'rgba(8, 26, 20, 0.35)',
    pattern: 'leaves',
    display: 'serif',
  },
  starlit: {
    id: 'starlit',
    nameKey: 'theme.starlit',
    bg: ['#070C26', '#182654', '#243B7A'],
    ink: '#ECF3FF',
    soft: '#A8BCEA',
    accent: '#9DDCFF',
    accentSoft: 'rgba(157, 220, 255, 0.18)',
    panel: 'rgba(6, 11, 32, 0.35)',
    pattern: 'stars',
    display: 'serif',
  },
  sunlit: {
    id: 'sunlit',
    nameKey: 'theme.sunlit',
    bg: ['#FFF6E6', '#FFE6C1', '#FFD497'],
    ink: '#5A3417',
    soft: '#8A5A2E',
    accent: '#D9781F',
    accentSoft: 'rgba(217, 120, 31, 0.14)',
    panel: 'rgba(255, 255, 255, 0.45)',
    pattern: 'rays',
    display: 'script',
  },
  frost: {
    id: 'frost',
    nameKey: 'theme.frost',
    bg: ['#F4FBFF', '#DFF1FF', '#C8E3F8'],
    ink: '#1E3A52',
    soft: '#4F6E88',
    accent: '#4E97D1',
    accentSoft: 'rgba(78, 151, 209, 0.14)',
    panel: 'rgba(255, 255, 255, 0.55)',
    pattern: 'flakes',
    display: 'serif',
  },
};

export const THEME_LIST = Object.values(THEMES);

export function themeOf(id: ThemeId): CardTheme {
  return THEMES[id] ?? THEMES['midnight-bloom'];
}

export function themeStyle(id: ThemeId): CSSProperties {
  const th = themeOf(id);
  return {
    '--card-a': th.bg[0],
    '--card-b': th.bg[1],
    '--card-c': th.bg[2],
    '--card-ink': th.ink,
    '--card-soft': th.soft,
    '--card-accent': th.accent,
    '--card-accent-soft': th.accentSoft,
    '--card-panel': th.panel,
    '--card-display': "'Cormorant Garamond', Georgia, serif",
  } as CSSProperties;
}
