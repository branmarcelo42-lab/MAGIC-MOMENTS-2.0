import type { Card, SharePayload } from '../types';
import { normalizeBackground } from './background';
import { normalizeScene } from './scene';
import { normalizeMusic } from './custom-music';
import { isBackgroundTemplateId } from '../data/backgroundTemplates';

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(code: string): string {
  const padded = code.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded.padEnd(Math.ceil(padded.length / 4) * 4, '='));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function buildPayload(card: Card): SharePayload {
  return {
    v: 1,
    id: card.id,
    o: card.occasion,
    t: card.theme,
    r: card.recipient,
    s: card.sender,
    m: card.message,
    l: card.language,
    st: card.soundtrack,
    k: card.stickers,
    c: card.createdAt,
    ds: card.selectedCardTemplateId ?? undefined,
    bg: card.background ?? undefined,
    sc: card.selectedBackgroundTemplateId ?? undefined,
    cm: normalizeMusic(card.customMusic) ?? undefined,
    p: card.publishedAt ? card.id : undefined,
  };
}

export function encodePayload(payload: SharePayload): string {
  return toBase64Url(JSON.stringify(payload));
}

export function decodePayload(code: string): SharePayload | null {
  try {
    const raw = JSON.parse(fromBase64Url(code)) as SharePayload;
    if (!raw || raw.v !== 1 || typeof raw.id !== 'string' || typeof raw.m !== 'string') return null;
    return {
      v: 1,
      id: raw.id,
      o: raw.o ?? 'justbecause',
      t: raw.t ?? 'midnight-bloom',
      r: raw.r ?? '',
      s: raw.s ?? '',
      m: raw.m ?? '',
      l: raw.l ?? 'en',
      st: raw.st ?? 'none',
      k: Array.isArray(raw.k) ? raw.k.slice(0, 6) : [],
      c: raw.c ?? Date.now(),
      /* `ds` carries only a greeting-card template id. A background id that a
         malformed link put here is dropped instead of being shown as art. */
      ds:
        typeof raw.ds === 'string' && raw.ds && !isBackgroundTemplateId(raw.ds)
          ? raw.ds
          : undefined,
      bg: normalizeBackground(raw.bg),
      /* `sc` is validated against the background collection and its kind. */
      sc: normalizeScene(raw.sc),
      cm: normalizeMusic(raw.cm),
    };
  } catch {
    return null;
  }
}

function origin(): string {
  return `${window.location.origin}${window.location.pathname}`;
}

export function publicCardUrl(payload: SharePayload): string {
  /* Published cards get a short, permanent URL that the Worker renders with
     Open Graph tags. Unpublished drafts keep the self-contained fallback. */
  if (payload.p) return `${window.location.origin}/c/${payload.p}`;
  return `${origin()}#/card/${encodePayload(payload)}`;
}

export function ownerCardUrl(id: string): string {
  return `${origin()}#/v/${id}`;
}

export function qrSheetUrl(id: string): string {
  return `${origin()}#/qr/${id}`;
}

export function navigate(path: string): void {
  if (window.location.hash === `#${path}`) return;
  window.location.hash = path;
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
}

export interface Route {
  name:
    | 'home'
    | 'create'
    | 'background'
    | 'music'
    | 'cards'
    | 'reminders'
    | 'alerts'
    | 'reveal'
    | 'view'
    | 'qr'
    | 'unknown';
  param?: string;
  query?: URLSearchParams;
}

export function parseRoute(hash: string, pathname = ''): Route {
  const clean = hash.replace(/^#/, '');

  /* A public card lives at /c/<id>; hash routes still take precedence so the
     recipient can leave the card for the create flow. */
  if (!clean || clean === '/') {
    const match = /^\/c\/([A-Za-z0-9-]{8,64})\/?$/.exec(pathname);
    if (match) return { name: 'reveal', param: match[1] };
    return { name: 'home' };
  }

  const [pathPart, queryPart] = clean.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const query = new URLSearchParams(queryPart ?? '');
  if (segments.length === 0) return { name: 'home' };
  const [head, param] = segments;
  switch (head) {
    case 'create':
      return { name: 'create', query };
    case 'background':
      return { name: 'background', query };
    case 'music':
      return { name: 'music', query };
    case 'cards':
      return { name: 'cards' };
    case 'reminders':
      return { name: 'reminders' };
    case 'alerts':
      return { name: 'alerts' };
    case 'card':
      return { name: 'reveal', param };
    case 'v':
      return { name: 'view', param };
    case 'qr':
      return { name: 'qr', param };
    default:
      return { name: 'unknown' };
  }
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', 'true');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export interface ShareTarget {
  id: 'whatsapp' | 'messenger' | 'facebook';
  href: (url: string, text: string) => string;
}

export const SHARE_TARGETS: ShareTarget[] = [
  {
    id: 'whatsapp',
    href: (url, text) => `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`,
  },
  {
    id: 'messenger',
    // Messenger has no unauthenticated web composer; this deep link opens the app's share sheet.
    href: (url) => `fb-messenger://share/?link=${encodeURIComponent(url)}`,
  },
  {
    id: 'facebook',
    href: (url) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
  },
];
