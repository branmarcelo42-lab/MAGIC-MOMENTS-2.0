import type { Lang, SharePayload } from '../types';
import { translate } from '../i18n/translations';

const LOCALE: Record<Lang, string> = {
  en: 'en_US',
  es: 'es_ES',
  fr: 'fr_FR',
  pt: 'pt_PT',
  hi: 'hi_IN',
};

const DEFAULT_TITLE = 'MAGIC MOMENTS — More Than a Card. A Connection.';
const DEFAULT_DESCRIPTION =
  'Create enchanted, personalized greeting cards with MAGI. Add a voice message, a soundtrack and a little magic, then share the moment with someone you love.';

function setMeta(kind: 'name' | 'property', key: string, content: string): void {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${kind}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(kind, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

/**
 * Localised, card-aware preview metadata. Crawlers that do not run JavaScript
 * still use the static brand tags in index.html — this upgrades the title and
 * description for every reader (and for share sheets) on the card itself.
 */
export function applyCardMeta(payload: SharePayload): void {
  const forWho = translate(payload.l, 'reveal.for', { recipient: payload.r || 'MAGIC MOMENTS' });
  const title = `${forWho} · MAGIC MOMENTS`;
  const description = `${forWho} — ${translate(payload.l, 'app.tagline')}`;

  document.title = title;
  setMeta('name', 'description', description);
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', description);
  setMeta('property', 'og:locale', LOCALE[payload.l]);
  setMeta(
    'property',
    'og:image',
    payload.p
      ? `${window.location.origin}/api/cards/${payload.p}/preview`
      : `${window.location.origin}/og/cover.jpg`,
  );
  setMeta('name', 'twitter:title', title);
  setMeta('name', 'twitter:description', description);
}

export function resetCardMeta(): void {
  document.title = DEFAULT_TITLE;
  setMeta('name', 'description', DEFAULT_DESCRIPTION);
  setMeta('property', 'og:title', DEFAULT_TITLE);
  setMeta('property', 'og:description', 'An enchanted greeting card, made just for you. Open it and feel the magic.');
  setMeta('property', 'og:locale', 'en_US');
  setMeta('name', 'twitter:title', DEFAULT_TITLE);
  setMeta('name', 'twitter:description', 'An enchanted greeting card, made just for you. Open it and feel the magic.');
}
