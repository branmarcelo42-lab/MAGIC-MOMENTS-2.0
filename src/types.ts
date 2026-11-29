export type Lang = 'en' | 'es' | 'fr' | 'pt' | 'hi';

export const LANGS: Lang[] = ['en', 'es', 'fr', 'pt', 'hi'];

/** The visitor's chosen royal title. Empty until the royal welcome is complete. */
export type RoyalTitle = 'princess' | 'prince';

export type OccasionId =
  | 'birthday'
  | 'anniversary'
  | 'wedding'
  | 'christmas'
  | 'valentines'
  | 'congratulations'
  | 'thankyou'
  | 'getwell'
  | 'newbaby'
  | 'justbecause';

export const OCCASIONS: OccasionId[] = [
  'birthday',
  'anniversary',
  'wedding',
  'christmas',
  'valentines',
  'congratulations',
  'thankyou',
  'getwell',
  'newbaby',
  'justbecause',
];

export type ThemeId = 'midnight-bloom' | 'rose-letters' | 'evergreen' | 'starlit' | 'sunlit' | 'frost';

/** 'none' means silence; anything else names a track in `data/music`. */
export type SoundtrackId = 'none' | (string & {});

/**
 * An optional printed background for the card. Absent means the card keeps the
 * paper that belongs to its design, which is the default and never changes.
 */
export interface CardBackground {
  /** A picture from the MAGIC MOMENTS gallery, or the creator's own upload. */
  kind: 'gallery' | 'upload';
  /** Gallery asset id, or the uploaded media key from the backend. */
  id: string;
  /** How the image sits on the page. */
  fit: 'cover' | 'contain';
  /** Focal point of the crop, 0-100. */
  focusX: number;
  focusY: number;
  /** 1 = no magnification, up to 2.2. */
  zoom: number;
  /** How strongly the card's own paper colour shows over the photo, 0-1. */
  veil: number;
}

/**
 * The scene painted behind the folded card. It is chosen separately from the
 * card design, so changing it never touches the card's own artwork.
 */
export interface CardScene {
  /**
   * A painted gallery scene, a painted photo background from the background
   * gallery, or the creator's own uploaded picture. All three are backgrounds
   * that sit behind the card; none of them is card artwork.
   */
  kind: 'scene' | 'photo' | 'upload';
  /** Scene id, or the uploaded media key from the backend. */
  id: string;
  fit: 'cover' | 'contain';
  focusX: number;
  focusY: number;
  zoom: number;
}

/**
 * A piece of music the creator uploaded from their own device. The audio bytes
 * live in the card's own storage (IndexedDB on this device, R2 once shared);
 * this is only the label the card carries.
 */
export interface CardMusic {
  name: string;
  seconds: number;
  mime: string;
}

export type ReactionId = 'love' | 'joy' | 'wow' | 'laugh' | 'grateful' | 'sparkle';

export const REACTIONS: ReactionId[] = ['love', 'joy', 'wow', 'laugh', 'grateful', 'sparkle'];

export interface Card {
  id: string;
  occasion: OccasionId;
  theme: ThemeId;
  recipient: string;
  sender: string;
  message: string;
  language: Lang;
  soundtrack: SoundtrackId;
  stickers: string[];
  /** The chosen greeting-card template (front + interior artwork). */
  selectedCardTemplateId?: string | null;
  /**
   * Legacy optional printed photo for the card pages. The creation flow no
   * longer offers it (a background must never become a card template); it is
   * kept so cards made before the separation still render and export exactly
   * as they did.
   */
  background?: CardBackground | null;
  /** The surrounding background template, independent of the card artwork. */
  selectedBackgroundTemplateId?: CardScene | null;
  /** Music the creator uploaded, instead of a library soundtrack. */
  customMusic?: CardMusic | null;
  hasVoice: boolean;
  voiceSeconds: number;
  createdAt: number;
  updatedAt: number;
  openedCount: number;
  lastOpenedAt: number | null;
  reactions: Record<ReactionId, number>;
  /** Set once the card has been saved to the sharing backend. */
  publishedAt?: number;
  /** Per-card secret that authorises updates. Stays on this device only. */
  ownerToken?: string;
  syncError?: string;
}

/** Compact payload embedded in a public share link. */
export interface SharePayload {
  v: 1;
  id: string;
  o: OccasionId;
  t: ThemeId;
  r: string;
  s: string;
  m: string;
  l: Lang;
  st: SoundtrackId;
  k: string[];
  c: number;
  /** Optional card template id (front + interior artwork), never a background. */
  ds?: string | null;
  /** Optional custom background, carried with the card so every device agrees. */
  bg?: CardBackground | null;
  /** Optional surrounding background template, independent of card artwork. */
  sc?: CardScene | null;
  /** Uploaded music's label, when the card carries its own track. */
  cm?: CardMusic | null;
  /** Public card id when the card is published to the backend. */
  p?: string;
}

export interface Reminder {
  id: string;
  person: string;
  occasion: OccasionId;
  /** MM-DD */
  date: string;
  leadDays: 1 | 3 | 7 | 14;
  country: string;
  createdAt: number;
}

export type NotificationKind = 'opened' | 'reaction';

export interface MagicNotification {
  id: string;
  kind: NotificationKind;
  cardId: string;
  cardTitle: string;
  who: string;
  reaction?: ReactionId;
  at: number;
  read: boolean;
  /** De-duplication key so a single open never notifies twice. */
  dedupe: string;
}

export interface Profile {
  name: string;
  title: RoyalTitle | '';
  language: Lang;
  country: string;
}

export interface CardDraft {
  id: string;
  occasion: OccasionId | null;
  theme: ThemeId;
  recipient: string;
  sender: string;
  message: string;
  language: Lang;
  soundtrack: SoundtrackId;
  stickers: string[];
  /** The greeting-card template chosen in the card gallery. */
  selectedCardTemplateId: string | null;
  /** The legacy printed page photo (no longer offered by the creation flow). */
  background: CardBackground | null;
  /** The surrounding background template chosen in the background gallery. */
  selectedBackgroundTemplateId: CardScene | null;
  customMusic: CardMusic | null;
  hasVoice: boolean;
  voiceSeconds: number;
}
