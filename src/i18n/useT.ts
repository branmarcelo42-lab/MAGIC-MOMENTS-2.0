import { useMemo } from 'react';
import { useMagic } from '../lib/store';
import { translate, type TKey } from './translations';
import type { Lang } from '../types';

export type TFn = (key: TKey, vars?: Record<string, string | number>) => string;

export function makeT(lang: Lang): TFn {
  return (key, vars) => translate(lang, key, vars);
}

export function useLang(): Lang {
  const { profile } = useMagic();
  return profile.language;
}

export function useT(langOverride?: Lang): TFn {
  const current = useLang();
  const lang = langOverride ?? current;
  return useMemo(() => makeT(lang), [lang]);
}

export function formatDate(timestamp: number, lang: Lang): string {
  try {
    return new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', year: 'numeric' }).format(timestamp);
  } catch {
    return new Date(timestamp).toLocaleDateString();
  }
}

export function formatMonthDay(mmdd: string, lang: Lang): string {
  const [m, d] = mmdd.split('-').map(Number);
  if (!m || !d) return mmdd;
  try {
    return new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long' }).format(new Date(2000, m - 1, d));
  } catch {
    return mmdd;
  }
}
