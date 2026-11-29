import { useSyncExternalStore } from 'react';
import { deleteMusic, deleteVoice } from './audio';
import type {
  Card,
  CardDraft,
  CardScene,
  Lang,
  MagicNotification,
  OccasionId,
  Profile,
  ReactionId,
  Reminder,
  RoyalTitle,
  SharePayload,
} from '../types';
import { detectCountry } from '../data/holidays';
import { royalName } from '../i18n/royal';
import { normalizeBackground } from './background';
import { normalizeScene } from './scene';
import { normalizeMusic } from './custom-music';
import { isBackgroundTemplateId } from '../data/backgroundTemplates';

const STORAGE_KEY = 'magic-moments.v2';
const ROYAL_LANGS: Record<string, true> = { en: true, es: true, fr: true, pt: true, hi: true };

function emptyReactions(): Record<ReactionId, number> {
  return { love: 0, joy: 0, wow: 0, laugh: 0, grateful: 0, sparkle: 0 };
}

interface PersistedState {
  version: 3;
  profile: Profile;
  cards: Card[];
  reminders: Reminder[];
  notifications: MagicNotification[];
  draft: CardDraft | null;
  /** Reactions this browser has already sent, per card id. */
  sentReactions: Record<string, ReactionId[]>;
  /** Server activity ids already turned into notifications. */
  seenEvents: string[];
}

/**
 * The only place old selection shapes are read. Cards written before the
 * galleries were renamed used `cardTemplateId`/`backgroundTemplateId`, and
 * before that `design`/`scene`. A background id found in the card slot is
 * dropped rather than drawn as artwork; a missing background falls back to the
 * house background. Neither choice can ever become the other type.
 */
interface StoredSelections {
  selectedCardTemplateId?: string | null;
  selectedBackgroundTemplateId?: CardScene | null;
  cardTemplateId?: string | null;
  backgroundTemplateId?: CardScene | null;
  design?: string | null;
  scene?: CardScene | null;
}

function migrateSelections(raw: StoredSelections): {
  selectedCardTemplateId: string | null;
  selectedBackgroundTemplateId: CardScene | null;
} {
  const cardId = raw.selectedCardTemplateId ?? raw.cardTemplateId ?? raw.design ?? null;
  return {
    selectedCardTemplateId:
      typeof cardId === 'string' && !isBackgroundTemplateId(cardId) ? cardId : null,
    selectedBackgroundTemplateId: normalizeScene(
      raw.selectedBackgroundTemplateId ?? raw.backgroundTemplateId ?? raw.scene,
    ),
  };
}

/** Removes the superseded key names, so a migrated record has one shape. */
function stripLegacySelectionKeys<T extends object>(value: T): T {
  const copy = { ...value };
  const record = copy as Record<string, unknown>;
  delete record.cardTemplateId;
  delete record.backgroundTemplateId;
  delete record.design;
  delete record.scene;
  return copy;
}

function defaultState(): PersistedState {
  return {
    version: 3,
    profile: { name: '', title: '', language: 'en', country: detectCountry() },
    cards: [],
    reminders: [],
    notifications: [],
    draft: null,
    sentReactions: {},
    seenEvents: [],
  };
}

function sanitize(raw: unknown): PersistedState {
  const base = defaultState();
  if (!raw || typeof raw !== 'object') return base;
  const data = raw as Partial<PersistedState> & { profile?: Partial<Profile> };
  const rawProfile: Partial<Profile> = data.profile ?? {};
  const title: RoyalTitle | '' =
    rawProfile.title === 'princess' || rawProfile.title === 'prince' ? rawProfile.title : '';
  return {
    version: 3,
    profile: {
      ...base.profile,
      ...rawProfile,
      title,
      name: typeof rawProfile.name === 'string' ? rawProfile.name : '',
      language: rawProfile.language && rawProfile.language in ROYAL_LANGS ? rawProfile.language : 'en',
    },
    cards: Array.isArray(data.cards)
      ? data.cards.map((card) => {
          const legacy = card as StoredSelections;
          return {
            ...stripLegacySelectionKeys(card),
            ...migrateSelections(legacy),
            background: normalizeBackground(card.background),
            customMusic: normalizeMusic((card as Partial<Card>).customMusic),
            reactions: { ...emptyReactions(), ...(card.reactions ?? {}) },
          };
        })
      : [],
    reminders: Array.isArray(data.reminders) ? data.reminders : [],
    notifications: Array.isArray(data.notifications) ? data.notifications : [],
    draft: data.draft
      ? (() => {
          const legacy = data.draft as StoredSelections;
          return {
            ...stripLegacySelectionKeys(data.draft),
            ...migrateSelections(legacy),
            background: normalizeBackground(data.draft.background),
            customMusic: normalizeMusic(data.draft.customMusic),
          };
        })()
      : null,
    sentReactions: data.sentReactions && typeof data.sentReactions === 'object' ? data.sentReactions : {},
    seenEvents: Array.isArray(data.seenEvents) ? data.seenEvents.filter((id): id is string => typeof id === 'string') : [],
  };
}

function read(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    return sanitize(JSON.parse(raw));
  } catch {
    return defaultState();
  }
}

let state: PersistedState = typeof localStorage === 'undefined' ? defaultState() : read();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function commit(next: PersistedState): void {
  state = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* Storage full or blocked: keep the in-memory state so the session still works. */
  }
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function snapshot(): PersistedState {
  return state;
}

export function useMagic(): PersistedState {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

/** Current cards without subscribing — used by background sync routines. */
export function getCards(): Card[] {
  return state.cards;
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY) {
      state = read();
      emit();
    }
  });
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `mm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

/* ------------------------------------------------------------------ profile */

export function setProfile(patch: Partial<Profile>): void {
  commit({ ...state, profile: { ...state.profile, ...patch } });
}

export function setLanguage(language: Lang): void {
  setProfile({ language });
}

/* -------------------------------------------------------------------- cards */

export function saveCard(card: Card): Card {
  const now = Date.now();
  const existing = state.cards.find((c) => c.id === card.id);
  const next: Card = existing
    ? { ...existing, ...card, createdAt: existing.createdAt, updatedAt: now }
    : { ...card, createdAt: card.createdAt || now, updatedAt: now };
  const cards = existing
    ? state.cards.map((c) => (c.id === card.id ? next : c))
    : [next, ...state.cards];
  commit({ ...state, cards });
  return next;
}

export function updateCard(id: string, patch: Partial<Card>): void {
  commit({
    ...state,
    cards: state.cards.map((card) => (card.id === id ? { ...card, ...patch, updatedAt: Date.now() } : card)),
  });
}

export function deleteCard(id: string): void {
  commit({
    ...state,
    cards: state.cards.filter((card) => card.id !== id),
    notifications: state.notifications.filter((n) => n.cardId !== id),
    draft: state.draft?.id === id ? null : state.draft,
  });
  void deleteVoice(id).catch(() => undefined);
  void deleteMusic(id).catch(() => undefined);
}

export function findCard(id: string): Card | undefined {
  return state.cards.find((card) => card.id === id);
}

/* --------------------------------------------------------------- draft flow */

export function saveDraft(draft: CardDraft): void {
  commit({ ...state, draft });
}

export function clearDraft(): void {
  if (!state.draft) return;
  commit({ ...state, draft: null });
}

/* ----------------------------------------------------------- notifications */

function pushNotification(input: Omit<MagicNotification, 'id' | 'at' | 'read'>): void {
  if (state.notifications.some((n) => n.dedupe === input.dedupe)) return;
  const notification: MagicNotification = {
    ...input,
    id: uid(),
    at: Date.now(),
    read: false,
  };
  commit({ ...state, notifications: [notification, ...state.notifications].slice(0, 200) });
}

export function markAllNotificationsRead(): void {
  commit({ ...state, notifications: state.notifications.map((n) => ({ ...n, read: true })) });
}

export function markNotificationRead(id: string): void {
  commit({
    ...state,
    notifications: state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
  });
}

export function clearNotifications(): void {
  commit({ ...state, notifications: [] });
}

function dayBucket(now = new Date()): string {
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}

/**
 * Records that a card was opened. Notifications are created only when the card
 * lives in this browser's own collection, and only once per card per day.
 */
export function recordOpen(payload: SharePayload): void {
  const own = state.cards.find((card) => card.id === payload.id);
  if (!own) return;
  const now = Date.now();
  commit({
    ...state,
    cards: state.cards.map((card) =>
      card.id === payload.id ? { ...card, openedCount: card.openedCount + 1, lastOpenedAt: now } : card,
    ),
  });
  pushNotification({
    kind: 'opened',
    cardId: payload.id,
    cardTitle: payload.r,
    who: '',
    dedupe: `open:${payload.id}:${dayBucket()}`,
  });
}

export function addReaction(payload: SharePayload, reaction: ReactionId): void {
  const own = state.cards.find((card) => card.id === payload.id);
  if (!own) return;
  const already = state.sentReactions[payload.id] ?? [];
  if (already.includes(reaction)) return;
  commit({
    ...state,
    cards: state.cards.map((card) =>
      card.id === payload.id
        ? { ...card, reactions: { ...card.reactions, [reaction]: (card.reactions[reaction] ?? 0) + 1 } }
        : card,
    ),
    sentReactions: { ...state.sentReactions, [payload.id]: [...already, reaction] },
  });
  pushNotification({
    kind: 'reaction',
    cardId: payload.id,
    cardTitle: payload.r,
    who: '',
    reaction,
    dedupe: `reaction:${payload.id}:${reaction}`,
  });
}

export function reactionsSentFor(cardId: string): ReactionId[] {
  return state.sentReactions[cardId] ?? [];
}

/* ------------------------------------------------------- backend activity sync */

export interface RemoteActivityEvent {
  id: string;
  kind: 'open' | 'reaction';
  reaction: ReactionId | null;
  at: number;
}

/**
 * Merge remote counts and turn new server activity into Magic Alerts. Events
 * already seen are ignored, which keeps alerts duplicate-free across reloads.
 */
export function ingestActivity(
  card: Card,
  activity: {
    openedCount: number;
    reactions: Record<ReactionId, number>;
    events: RemoteActivityEvent[];
  },
): void {
  const seen = new Set(state.seenEvents);
  const additions: MagicNotification[] = [];

  for (const event of activity.events) {
    if (seen.has(event.id)) continue;
    seen.add(event.id);
    additions.push({
      id: uid(),
      kind: event.kind === 'open' ? 'opened' : 'reaction',
      cardId: card.id,
      cardTitle: card.recipient,
      who: '',
      reaction: event.reaction ?? undefined,
      at: event.at,
      read: false,
      dedupe: `evt:${event.id}`,
    });
  }

  commit({
    ...state,
    cards: state.cards.map((item) =>
      item.id === card.id
        ? { ...item, openedCount: activity.openedCount, reactions: { ...item.reactions, ...activity.reactions } }
        : item,
    ),
    notifications: additions.length
      ? [...additions, ...state.notifications]
          .sort((a, b) => b.at - a.at)
          .slice(0, 200)
      : state.notifications,
    seenEvents: Array.from(seen).slice(-500),
  });
}

/* ----------------------------------------------------------------- reminders */

export function saveReminder(reminder: Reminder): void {
  const exists = state.reminders.some((r) => r.id === reminder.id);
  commit({
    ...state,
    reminders: exists ? state.reminders.map((r) => (r.id === reminder.id ? reminder : r)) : [...state.reminders, reminder],
  });
}

export function deleteReminder(id: string): void {
  commit({ ...state, reminders: state.reminders.filter((r) => r.id !== id) });
}

/* -------------------------------------------------------------------- backup */

export function exportBackup(): string {
  return JSON.stringify({ ...state, exportedAt: new Date().toISOString() }, null, 2);
}

export function importBackup(json: string): boolean {
  try {
    const parsed = sanitize(JSON.parse(json));
    commit(parsed);
    return true;
  } catch {
    return false;
  }
}

export function newCardDraft(lang: Lang, occasion: OccasionId | null = null): CardDraft {
  return {
    id: uid(),
    occasion,
    theme: 'midnight-bloom',
    recipient: '',
    sender: royalName(state.profile.title, state.profile.name, state.profile.language),
    message: '',
    language: lang,
    soundtrack: 'none',
    stickers: [],
    selectedCardTemplateId: null,
    background: null,
    selectedBackgroundTemplateId: null,
    customMusic: null,
    hasVoice: false,
    voiceSeconds: 0,
  };
}
