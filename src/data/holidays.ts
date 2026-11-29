import type { OccasionId } from '../types';

export interface Country {
  code: string;
}

/** Countries whose holiday calendar we can propose dates for. */
export const COUNTRIES: Country[] = [
  { code: 'US' },
  { code: 'GB' },
  { code: 'CA' },
  { code: 'AU' },
  { code: 'IE' },
  { code: 'IN' },
  { code: 'BR' },
  { code: 'MX' },
  { code: 'FR' },
  { code: 'ES' },
  { code: 'DE' },
  { code: 'PT' },
];

export function countryName(code: string, lang: string): string {
  try {
    const dn = new Intl.DisplayNames([lang], { type: 'region' });
    return dn.of(code) || code;
  } catch {
    return code;
  }
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function iso(d: Date): string {
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** nth (1-based) weekday of a month: weekday 0 = Sunday. */
function nthWeekday(year: number, month: number, weekday: number, n: number): Date {
  const first = new Date(year, month, 1);
  const offset = (weekday - first.getDay() + 7) % 7;
  return new Date(year, month, 1 + offset + (n - 1) * 7);
}

function lastWeekday(year: number, month: number, weekday: number): Date {
  const last = new Date(year, month + 1, 0);
  const offset = (last.getDay() - weekday + 7) % 7;
  return new Date(year, month, last.getDate() - offset);
}

/** Anonymous Gregorian algorithm. */
function easter(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31) - 1;
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month, day);
}

function mothersDay(country: string, year: number): Date {
  if (country === 'GB' || country === 'IE') {
    const e = easter(year);
    const lentStart = new Date(e);
    lentStart.setDate(e.getDate() - 21);
    return lentStart; // fourth Sunday of Lent = 3 weeks before Easter
  }
  if (country === 'MX') return new Date(year, 4, 10);
  if (country === 'FR') return lastWeekday(year, 4, 0);
  if (country === 'ES') return nthWeekday(year, 4, 0, 1);
  return nthWeekday(year, 4, 0, 2);
}

function fathersDay(country: string, year: number): Date {
  if (country === 'ES') return new Date(year, 2, 19);
  if (country === 'BR') return nthWeekday(year, 7, 0, 2);
  if (country === 'AU') return nthWeekday(year, 8, 0, 1);
  return nthWeekday(year, 5, 0, 3);
}

export interface HolidaySuggestion {
  occasion: OccasionId;
  date: string;
  key: 'valentines' | 'christmas' | 'mothers' | 'fathers';
}

/**
 * Country-aware dates for the recurring occasions a reminder might want.
 * Dates are calendar dates; timezone handling happens when comparing.
 */
export function countryHolidays(country: string, year: number): HolidaySuggestion[] {
  return [
    { occasion: 'valentines', date: '02-14', key: 'valentines' },
    { occasion: 'thankyou', date: iso(mothersDay(country, year)), key: 'mothers' },
    { occasion: 'thankyou', date: iso(fathersDay(country, year)), key: 'fathers' },
    { occasion: 'christmas', date: '12-25', key: 'christmas' },
  ];
}

/** Days from today (in the user's timezone) until the next occurrence of MM-DD. */
export function daysUntil(dateMMDD: string, now = new Date()): number {
  const [m, d] = dateMMDD.split('-').map(Number);
  if (!m || !d) return 9999;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = new Date(now.getFullYear(), m - 1, d);
  if (next < today) next = new Date(now.getFullYear() + 1, m - 1, d);
  return Math.round((next.getTime() - today.getTime()) / 86_400_000);
}

export function userTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function detectCountry(): string {
  try {
    const locale = new Intl.Locale(navigator.language);
    const region = (locale as Intl.Locale & { region?: string }).region;
    if (region) return region;
  } catch {
    /* fall through */
  }
  const parts = (navigator.language || 'en-US').split('-');
  return parts[1] || 'US';
}
