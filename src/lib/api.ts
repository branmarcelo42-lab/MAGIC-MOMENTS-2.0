import { getMusic, getVoice } from './audio';
import { renderCardImage } from './image';
import { buildPayload } from './share';
import { findCard, getCards, ingestActivity, updateCard } from './store';
import type { Card, ReactionId, SharePayload } from '../types';
import { normalizeMusic } from './custom-music';

/**
 * The card backend: a Cloudflare Worker with D1 (card records) and R2 (voice
 * messages and preview images). Everything here is same-origin, so a deployed
 * BUILD and the local dev proxy talk to the same API paths.
 */

export interface RemoteCard extends SharePayload {
  updatedAt: number;
  hasVoice: boolean;
  hasMusic?: boolean;
  voiceSeconds: number;
  openedCount: number;
  reactions: Record<ReactionId, number>;
}

export interface ActivityEvent {
  id: string;
  kind: 'open' | 'reaction';
  reaction: ReactionId | null;
  at: number;
}

export interface Activity {
  openedCount: number;
  reactions: Record<ReactionId, number>;
  events: ActivityEvent[];
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function isRemoteCardId(id: string | undefined): boolean {
  return Boolean(id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id));
}

export function newOwnerToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function ownerHeaders(token: string, extra: Record<string, string> = {}): Record<string, string> {
  return { 'x-owner-token': token, ...extra };
}

async function failure(response: Response): Promise<ApiError> {
  let message = `Request failed (${response.status})`;
  try {
    const body = (await response.json()) as { error?: string };
    if (body.error) message = body.error;
  } catch {
    /* keep the status message */
  }
  return new ApiError(message, response.status);
}

function remoteToPayload(card: RemoteCard): SharePayload {
  return {
    v: 1,
    id: card.id,
    o: card.o,
    t: card.t,
    r: card.r,
    s: card.s,
    m: card.m,
    l: card.l,
    st: card.st,
    k: card.k,
    c: card.c,
    ds: card.ds ?? null,
    bg: card.bg ?? null,
    sc: card.sc ?? null,
    cm: normalizeMusic(card.cm),
    p: card.id,
  };
}

export function remotePayload(card: RemoteCard): SharePayload {
  return remoteToPayload(card);
}

export async function fetchPublicCard(id: string): Promise<RemoteCard | null> {
  const response = await fetch(`/api/cards/${encodeURIComponent(id)}`, {
    headers: { accept: 'application/json' },
    cache: 'no-store',
  });
  if (response.status === 404) return null;
  if (!response.ok) throw await failure(response);
  return (await response.json()) as RemoteCard;
}

export async function sendCardEvent(
  id: string,
  event: { kind: 'open' } | { kind: 'reaction'; reaction: ReactionId },
): Promise<void> {
  try {
    await fetch(`/api/cards/${encodeURIComponent(id)}/events`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(event),
      keepalive: true,
    });
  } catch {
    /* a card still opens if the counter cannot be recorded */
  }
}

export function voiceUrl(id: string, version = 0): string {
  return `/api/cards/${encodeURIComponent(id)}/voice?v=${version}`;
}

export function musicUrl(id: string, version = 0): string {
  return `/api/cards/${encodeURIComponent(id)}/music?v=${version}`;
}

export function previewUrl(id: string, version = 0): string {
  return `/api/cards/${encodeURIComponent(id)}/preview?v=${version}`;
}

async function uploadVoice(id: string, token: string, blob: Blob): Promise<void> {
  const type = blob.type || 'audio/webm';
  const response = await fetch(`/api/cards/${encodeURIComponent(id)}/voice`, {
    method: 'PUT',
    headers: ownerHeaders(token, { 'content-type': type }),
    body: blob,
  });
  if (!response.ok) throw await failure(response);
}

async function uploadMusic(id: string, token: string, blob: Blob): Promise<void> {
  const type = blob.type || 'audio/mpeg';
  const response = await fetch(`/api/cards/${encodeURIComponent(id)}/music`, {
    method: 'PUT',
    headers: ownerHeaders(token, { 'content-type': type }),
    body: blob,
  });
  if (!response.ok) throw await failure(response);
}

async function uploadPreview(id: string, token: string, blob: Blob): Promise<void> {
  const response = await fetch(`/api/cards/${encodeURIComponent(id)}/preview`, {
    method: 'PUT',
    headers: ownerHeaders(token, { 'content-type': blob.type || 'image/png' }),
    body: blob,
  });
  if (!response.ok) throw await failure(response);
}

export async function publishCard(
  card: Card,
  voice: Blob | null = null,
  music: Blob | null = null,
): Promise<Card> {
  const token = card.ownerToken || newOwnerToken();
  const response = await fetch(`/api/cards/${encodeURIComponent(card.id)}`, {
    method: 'PUT',
    headers: ownerHeaders(token, { 'content-type': 'application/json' }),
    body: JSON.stringify({
      o: card.occasion,
      t: card.theme,
      r: card.recipient,
      s: card.sender,
      m: card.message,
      l: card.language,
      st: card.soundtrack,
      k: card.stickers,
      c: card.createdAt,
      ds: card.selectedCardTemplateId ?? null,
      bg: card.background ?? null,
      sc: card.selectedBackgroundTemplateId ?? null,
      cm: card.customMusic ?? null,
      hasVoice: card.hasVoice,
      voiceSeconds: card.voiceSeconds,
    }),
  });
  if (!response.ok) throw await failure(response);

  if (voice) await uploadVoice(card.id, token, voice);
  if (music) await uploadMusic(card.id, token, music);

  try {
    const preview = await renderCardImage(buildPayload({ ...card, publishedAt: Date.now(), ownerToken: token }), 'feed');
    await uploadPreview(card.id, token, preview);
  } catch {
    /* the OG image falls back to the branded artwork */
  }

  const patch = { ownerToken: token, publishedAt: Date.now(), syncError: undefined };
  updateCard(card.id, patch);
  return { ...card, ...patch };
}

/** Publish on demand (old local cards, retries) and return the stored record. */
export async function ensurePublished(card: Card): Promise<Card> {
  if (card.publishedAt && card.ownerToken) return card;
  const voice = card.hasVoice ? await getVoice(card.id) : null;
  const music = card.customMusic ? await getMusic(card.id) : null;
  return publishCard(card, voice, music);
}

/**
 * Make sure every saved card exists on the backend, then pull cross-device
 * opens and reactions into Magic Alerts. Server events are deduplicated by id,
 * so running this on every visit is safe. Failures are silent: offline cards
 * stay available locally and sync on a later visit.
 */
export async function syncRemoteCards(): Promise<void> {
  for (const card of getCards()) {
    let ready = card;
    if (!ready.publishedAt) {
      try {
        ready = await ensurePublished(ready);
      } catch {
        continue;
      }
    }
    if (!ready.ownerToken) continue;
    try {
      const activity = await fetchActivity(ready.id, ready.ownerToken);
      const stored = findCard(ready.id);
      if (activity && stored) ingestActivity(stored, activity);
    } catch {
      /* offline: the next visit will catch up */
    }
  }
}

export async function fetchActivity(id: string, token: string): Promise<Activity | null> {
  const response = await fetch(`/api/cards/${encodeURIComponent(id)}/activity`, {
    headers: ownerHeaders(token, { accept: 'application/json' }),
    cache: 'no-store',
  });
  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok) throw await failure(response);
  return (await response.json()) as Activity;
}

export async function deleteRemoteCard(card: Card): Promise<void> {
  if (!card.ownerToken) return;
  try {
    await fetch(`/api/cards/${encodeURIComponent(card.id)}`, {
      method: 'DELETE',
      headers: ownerHeaders(card.ownerToken),
      keepalive: true,
    });
  } catch {
    /* the local card is still removed */
  }
}

export async function deleteRemoteMusic(card: Card): Promise<void> {
  if (!card.ownerToken || !card.publishedAt) return;
  try {
    await fetch(`/api/cards/${encodeURIComponent(card.id)}/music`, {
      method: 'DELETE',
      headers: ownerHeaders(card.ownerToken),
      keepalive: true,
    });
  } catch {
    /* the card metadata still reflects the removal */
  }
}

export async function deleteRemoteVoice(card: Card): Promise<void> {
  if (!card.ownerToken || !card.publishedAt) return;
  try {
    await fetch(`/api/cards/${encodeURIComponent(card.id)}/voice`, {
      method: 'DELETE',
      headers: ownerHeaders(card.ownerToken),
      keepalive: true,
    });
  } catch {
    /* the card metadata still reflects the removal */
  }
}
