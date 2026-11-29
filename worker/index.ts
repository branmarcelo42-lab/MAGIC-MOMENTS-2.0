/* MAGIC MOMENTS — card sharing API (Cloudflare Worker + D1 + R2).
   No npm dependencies: the Worker is bundled by esbuild and deployed to
   Freebuff Sites. Public IDs are the card UUIDs; management endpoints require
   the per-card owner token, stored only as a SHA-256 hash. */

import { cardTemplateOf } from '../src/data/designs';
import { backgroundTemplateOf } from '../src/data/backgroundTemplates';

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(column?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[]; success: boolean }>;
  run(): Promise<{ success: boolean }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  exec(query: string): Promise<unknown>;
  batch(statements: D1PreparedStatement[]): Promise<unknown>;
}

interface R2ObjectBody {
  body: ReadableStream;
  size: number;
  httpMetadata?: { contentType?: string };
  range?: { offset: number; length: number };
}

interface R2Bucket {
  put(
    key: string,
    value: ArrayBuffer | ReadableStream | string,
    options?: { httpMetadata?: { contentType?: string; cacheControl?: string } },
  ): Promise<unknown>;
  get(key: string, options?: { range?: { offset: number; length: number } }): Promise<R2ObjectBody | null>;
  head(key: string): Promise<{ size: number; httpMetadata?: { contentType?: string } } | null>;
  delete(key: string): Promise<void>;
}

interface Env {
  DB: D1Database;
  FILES: R2Bucket;
  ASSETS: { fetch(request: Request | string): Promise<Response> };
}

interface CardRow {
  id: string;
  owner_hash: string;
  occasion: string;
  theme: string;
  recipient: string;
  sender: string;
  message: string;
  lang: string;
  soundtrack: string;
  stickers: string;
  design: string | null;
  background: string | null;
  scene: string | null;
  custom_music: string | null;
  created_at: number;
  updated_at: number;
  has_voice: number;
  voice_seconds: number;
  voice_type: string | null;
  opened_count: number;
  reactions: string;
  published_at: number | null;
}

interface EventRow {
  id: string;
  card_id: string;
  kind: string;
  reaction: string | null;
  at: number;
}

const OCCASIONS = new Set([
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
]);
const THEMES = new Set(['midnight-bloom', 'rose-letters', 'evergreen', 'starlit', 'sunlit', 'frost']);
const LANGS = new Set(['en', 'es', 'fr', 'pt', 'hi']);
/* The library is data-driven and grows without a Worker deploy, so the id is
   validated by shape rather than by a frozen list. */
const SOUNDTRACK_ID = /^[a-z0-9-]{2,40}$/;
const REACTIONS = new Set(['love', 'joy', 'wow', 'laugh', 'grateful', 'sparkle']);
const AUDIO_TYPES = new Set(['audio/webm', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/mpeg', 'audio/aac']);
/* Personal music arrives as the sender's own file, so the server accepts the
   common formats a phone or desktop actually produces and sniffs the bytes. */
const MUSIC_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/mp4',
  'audio/x-m4a',
  'audio/aac',
  'audio/ogg',
  'audio/webm',
]);
const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

const MAX_VOICE_BYTES = 12 * 1024 * 1024;
const MAX_PREVIEW_BYTES = 3 * 1024 * 1024;
const MAX_BACKGROUND_BYTES = 6 * 1024 * 1024;
const MAX_MUSIC_BYTES = 16 * 1024 * 1024;
const MAX_MUSIC_SECONDS = 600;
const MEDIA_KEY = /^[a-f0-9]{32,64}\.(jpg|png|webp)$/;
const GALLERY_ID = /^[a-z0-9-]{3,64}$/;
const DESIGN_ID = /^[a-z0-9-]{2,40}$/;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS cards (
  id TEXT PRIMARY KEY,
  owner_hash TEXT NOT NULL,
  occasion TEXT NOT NULL,
  theme TEXT NOT NULL,
  recipient TEXT NOT NULL,
  sender TEXT NOT NULL,
  message TEXT NOT NULL,
  lang TEXT NOT NULL,
  soundtrack TEXT NOT NULL DEFAULT 'none',
  stickers TEXT NOT NULL DEFAULT '[]',
  design TEXT,
  background TEXT,
  scene TEXT,
  custom_music TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  has_voice INTEGER NOT NULL DEFAULT 0,
  voice_seconds INTEGER NOT NULL DEFAULT 0,
  voice_type TEXT,
  opened_count INTEGER NOT NULL DEFAULT 0,
  reactions TEXT NOT NULL DEFAULT '{}',
  published_at INTEGER
);
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  card_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  reaction TEXT,
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_card ON events (card_id, at DESC);
`;

/* ------------------------------------------------------------------ helpers */

function json(data: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      ...extra,
    },
  });
}

function bad(message: string, status = 400): Response {
  return json({ error: message }, status);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function clean(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function ownerToken(request: Request): string {
  const header = request.headers.get('x-owner-token') ?? '';
  if (header) return header;
  const auth = request.headers.get('authorization') ?? '';
  return auth.toLowerCase().startsWith('bearer ') ? auth.slice(7) : '';
}

function emptyReactions(): Record<string, number> {
  return { love: 0, joy: 0, wow: 0, laugh: 0, grateful: 0, sparkle: 0 };
}

function parseReactions(raw: string | null): Record<string, number> {
  try {
    const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    const base = emptyReactions();
    for (const key of Object.keys(base)) {
      if (typeof parsed[key] === 'number' && Number.isFinite(parsed[key])) base[key] = Math.max(0, parsed[key] as number);
    }
    return base;
  } catch {
    return emptyReactions();
  }
}

function parseStickers(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === 'string' && item.length > 0).slice(0, 6);
}

/** A stored background, read back defensively: a corrupt row is simply "no background". */
function parseBackgroundText(raw: string | null) {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Record<string, unknown>;
    return parseBackgroundInput(value) ?? null;
  } catch {
    return null;
  }
}

/**
 * Validates the creator's background choice. Gallery ids and uploaded media
 * keys are the only two shapes accepted, and every number is clamped so a
 * crafted request cannot produce an unreadable card.
 */
function parseBackgroundInput(raw: unknown) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== 'object') return null;
  const value = raw as Record<string, unknown>;
  const kind = value.kind === 'gallery' || value.kind === 'upload' ? value.kind : null;
  if (!kind) return null;
  const id = typeof value.id === 'string' ? value.id.trim() : '';
  if (kind === 'gallery' && !GALLERY_ID.test(id)) return null;
  if (kind === 'upload' && !MEDIA_KEY.test(id)) return null;
  const num = (input: unknown, fallback: number, min: number, max: number) => {
    const parsed = typeof input === 'number' && Number.isFinite(input) ? input : fallback;
    return Math.min(max, Math.max(min, parsed));
  };
  return {
    kind,
    id,
    fit: value.fit === 'contain' ? 'contain' : 'cover',
    focusX: num(value.focusX, 50, 0, 100),
    focusY: num(value.focusY, 50, 0, 100),
    zoom: num(value.zoom, 1, 1, 2.2),
    veil: num(value.veil, 0.62, 0.35, 0.9),
  };
}

/** A stored surrounding scene, read back defensively. */
function parseSceneText(raw: string | null) {
  if (!raw) return null;
  try {
    return parseSceneInput(JSON.parse(raw)) ?? null;
  } catch {
    return null;
  }
}

/**
 * Validates the surrounding scene. Scenes are kept in their own column with
 * their own shape, so a scene can never overwrite the card's artwork. Both
 * surrounding-background kinds are accepted: a CSS-painted scene and a painted
 * background-gallery photo (`photo`). Neither is ever card artwork.
 */
function parseSceneInput(raw: unknown) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== 'object') return null;
  const value = raw as Record<string, unknown>;
  const kind =
    value.kind === 'scene' || value.kind === 'photo' || value.kind === 'upload' ? value.kind : null;
  if (!kind) return null;
  const id = typeof value.id === 'string' ? value.id.trim() : '';
  if ((kind === 'scene' || kind === 'photo') && !GALLERY_ID.test(id)) return null;
  if (kind === 'upload' && !MEDIA_KEY.test(id)) return null;
  /* The id must belong to the surrounding-background collection, and to the
     matching kind. A card-template id can never be stored as a background. */
  if (kind === 'scene' || kind === 'photo') {
    const template = backgroundTemplateOf(id);
    if (!template) return null;
    if (kind === 'scene' && template.kind !== 'painted') return null;
    if (kind === 'photo' && template.kind !== 'photo') return null;
  }
  const num = (input: unknown, fallback: number, min: number, max: number) => {
    const parsed = typeof input === 'number' && Number.isFinite(input) ? input : fallback;
    return Math.min(max, Math.max(min, parsed));
  };
  return {
    kind,
    id,
    fit: value.fit === 'contain' ? 'contain' : 'cover',
    focusX: num(value.focusX, 50, 0, 100),
    focusY: num(value.focusY, 50, 0, 100),
    zoom: num(value.zoom, 1, 1, 2.2),
  };
}

/** Trusts the pixels, not the declared type: only real JPEG, PNG and WebP pass. */
function sniffImage(bytes: Uint8Array): 'jpg' | 'png' | 'webp' | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'png';
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'webp';
  }
  return null;
}

async function putMedia(env: Env, request: Request): Promise<Response> {
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > MAX_BACKGROUND_BYTES) return bad('That photo is too large', 413);
  const body = new Uint8Array(await request.arrayBuffer());
  if (body.byteLength === 0) return bad('Empty upload');
  if (body.byteLength > MAX_BACKGROUND_BYTES) return bad('That photo is too large', 413);

  const extension = sniffImage(body);
  if (!extension) return bad('Portraits must be JPEG, PNG or WebP', 415);

  /* Content-addressed, so the same photo is stored once no matter how many
     cards use it, and a saved card keeps its picture even if the file name
     on the creator's phone changes. */
  const digest = await crypto.subtle.digest('SHA-256', body);
  const hash = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
  const key = `${hash}.${extension}`;
  const type = extension === 'jpg' ? 'image/jpeg' : `image/${extension}`;
  await env.FILES.put(`bg/${key}`, body, {
    httpMetadata: { contentType: type, cacheControl: 'public, max-age=31536000, immutable' },
  });
  return json({ ok: true, key, bytes: body.byteLength, type });
}

async function getMedia(env: Env, key: string): Promise<Response> {
  if (!MEDIA_KEY.test(key)) return bad('Not found', 404);
  const object = await env.FILES.get(`bg/${key}`);
  if (!object) return bad('Not found', 404);
  return new Response(object.body, {
    headers: {
      'content-type': object.httpMetadata?.contentType ?? 'image/jpeg',
      'cache-control': 'public, max-age=31536000, immutable',
      'content-length': String(object.size),
      'x-content-type-options': 'nosniff',
    },
  });
}

/** A stored personal-music label, read back defensively. */
function parseMusicText(value: string | null): { name: string; seconds: number; mime: string } | null {
  if (!value) return null;
  try {
    return parseMusicInput(JSON.parse(value));
  } catch {
    return null;
  }
}

/** Validates the small label a card carries for its uploaded track. */
function parseMusicInput(raw: unknown): { name: string; seconds: number; mime: string } | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Record<string, unknown>;
  const name = clean(value.name, 80);
  const mime = clean(value.mime, 40).toLowerCase();
  if (!name || !MUSIC_TYPES.has(mime)) return null;
  const seconds = Number(value.seconds);
  return {
    name,
    mime,
    seconds: Number.isFinite(seconds) ? Math.max(0, Math.min(MAX_MUSIC_SECONDS, Math.round(seconds))) : 0,
  };
}

/** Recognises the container by its header so a mislabelled file is refused. */
function looksLikeAudio(bytes: Uint8Array): boolean {
  const ascii = (start: number, length: number) =>
    String.fromCharCode(...bytes.slice(start, start + length));
  if (bytes.length < 12) return false;
  if (ascii(0, 3) === 'ID3') return true;
  if (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) return true;
  if (ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WAVE') return true;
  if (ascii(4, 4) === 'ftyp') return true;
  if (ascii(0, 4) === 'OggS') return true;
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return true;
  return false;
}

/** A stored card-template id is only returned if it still names card art. */
function storedDesign(raw: string | null): string | null {
  return raw && cardTemplateOf(raw) ? raw : null;
}

function publicCard(row: CardRow) {
  return {
    id: row.id,
    o: row.occasion,
    t: row.theme,
    r: row.recipient,
    s: row.sender,
    m: row.message,
    l: row.lang,
    st: row.soundtrack,
    k: (() => {
      try {
        return JSON.parse(row.stickers) as string[];
      } catch {
        return [];
      }
    })(),
    ds: storedDesign(row.design),
    bg: parseBackgroundText(row.background),
    sc: parseSceneText(row.scene),
    cm: parseMusicText(row.custom_music),
    hasMusic: Boolean(row.custom_music),
    c: row.created_at,
    updatedAt: row.updated_at,
    hasVoice: row.has_voice === 1,
    voiceSeconds: row.voice_seconds,
    openedCount: row.opened_count,
    reactions: parseReactions(row.reactions),
  };
}

let schemaPromise: Promise<void> | null = null;

const MIGRATIONS = [
  'ALTER TABLE cards ADD COLUMN background TEXT',
  'ALTER TABLE cards ADD COLUMN design TEXT',
  'ALTER TABLE cards ADD COLUMN scene TEXT',
  'ALTER TABLE cards ADD COLUMN custom_music TEXT',
];

async function initSchema(env: Env): Promise<void> {
  try {
    await env.DB.exec(SCHEMA);
  } catch {
    const statements = SCHEMA.split(';')
      .map((statement) => statement.trim())
      .filter(Boolean);
    for (const statement of statements) {
      await env.DB.prepare(statement).run();
    }
  }
  /* Cards created before backgrounds existed keep working: the column is added
     in place, and a column that is already there is the normal case. */
  for (const migration of MIGRATIONS) {
    try {
      await env.DB.prepare(migration).run();
    } catch (error) {
      if (!String(error).includes('duplicate column')) {
        console.error('migration', migration, error);
      }
    }
  }
}

function ensureSchema(env: Env): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = initSchema(env).catch((error) => {
      schemaPromise = null;
      throw error;
    });
  }
  return schemaPromise;
}

async function readCard(env: Env, id: string): Promise<CardRow | null> {
  return env.DB.prepare('SELECT * FROM cards WHERE id = ?').bind(id).first<CardRow>();
}

const CARD_ID = /^[A-Za-z0-9-]{8,64}$/;

/* --------------------------------------------------------------------- API */

async function putCard(env: Env, id: string, request: Request): Promise<Response> {
  const token = ownerToken(request);
  if (token.length < 16 || token.length > 200) return bad('Owner token required', 401);

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return bad('Invalid JSON body');
  }

  const payloadText = JSON.stringify(body);
  if (payloadText.length > 120_000) return bad('Card is too large', 413);

  const occasion = clean(body.o, 40);
  const theme = clean(body.t, 40);
  const lang = clean(body.l, 5);
  const soundtrack = clean(body.st, 40) || 'none';
  const recipient = clean(body.r, 60);
  const sender = clean(body.s, 60);
  const message = clean(body.m, 600);
  const stickers = parseStickers(body.k);
  const design = clean(body.ds, 40) || null;
  if (design && !DESIGN_ID.test(design)) return bad('Unknown design');
  if (design && !cardTemplateOf(design)) {
    return bad(
      backgroundTemplateOf(design)
        ? 'A background cannot be a card template'
        : 'Unknown design',
    );
  }
  let background: string | null = null;
  if (body.bg !== undefined && body.bg !== null) {
    const parsed = parseBackgroundInput(body.bg);
    if (!parsed) return bad('Unknown background');
    background = JSON.stringify(parsed);
  }
  let scene: string | null = null;
  if (body.sc !== undefined && body.sc !== null) {
    const parsed = parseSceneInput(body.sc);
    if (!parsed) return bad('Unknown scene');
    scene = JSON.stringify(parsed);
  }
  let customMusic: string | null = null;
  if (body.cm !== undefined && body.cm !== null) {
    const parsed = parseMusicInput(body.cm);
    if (!parsed) return bad('Unknown music');
    customMusic = JSON.stringify(parsed);
  }
  const hasVoice = body.hasVoice === true || body.hasVoice === 1;
  const voiceSeconds = Math.max(0, Math.min(600, Number(body.voiceSeconds) || 0));
  const createdAt = Math.max(0, Number(body.c) || Date.now());

  if (!OCCASIONS.has(occasion)) return bad('Unknown occasion');
  if (!THEMES.has(theme)) return bad('Unknown theme');
  if (!LANGS.has(lang)) return bad('Unknown language');
  if (soundtrack !== 'none' && !SOUNDTRACK_ID.test(soundtrack)) return bad('Unknown soundtrack');
  if (!recipient) return bad('Recipient is required');

  const ownerHash = await sha256Hex(token);
  const existing = await readCard(env, id);
  const now = Date.now();

  if (existing) {
    if (existing.owner_hash !== ownerHash) return bad('This card belongs to someone else', 403);
    await env.DB.prepare(
      `UPDATE cards SET occasion = ?, theme = ?, recipient = ?, sender = ?, message = ?, lang = ?,
        soundtrack = ?, stickers = ?, design = ?, background = ?, scene = ?, custom_music = ?, updated_at = ?,
        has_voice = ?, voice_seconds = ?
       WHERE id = ?`,
    )
      .bind(
        occasion,
        theme,
        recipient,
        sender,
        message,
        lang,
        soundtrack,
        JSON.stringify(stickers),
        design,
        background,
        scene,
        customMusic,
        now,
        hasVoice ? 1 : 0,
        voiceSeconds,
        id,
      )
      .run();
  } else {
    await env.DB.prepare(
      `INSERT INTO cards
        (id, owner_hash, occasion, theme, recipient, sender, message, lang, soundtrack, stickers,
         design, background, scene, custom_music, created_at, updated_at, has_voice, voice_seconds, opened_count, reactions, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    )
      .bind(
        id,
        ownerHash,
        occasion,
        theme,
        recipient,
        sender,
        message,
        lang,
        soundtrack,
        JSON.stringify(stickers),
        design,
        background,
        scene,
        customMusic,
        createdAt,
        now,
        hasVoice ? 1 : 0,
        voiceSeconds,
        JSON.stringify(emptyReactions()),
        now,
      )
      .run();
  }

  const saved = await readCard(env, id);
  return json({ ok: true, card: saved ? publicCard(saved) : null });
}

async function getCard(env: Env, id: string): Promise<Response> {
  const row = await readCard(env, id);
  if (!row) return bad('Card not found', 404);
  return json(publicCard(row), 200, { 'cache-control': 'public, max-age=30' });
}

async function deleteCard(env: Env, id: string, request: Request): Promise<Response> {
  const token = ownerToken(request);
  if (!token) return bad('Owner token required', 401);
  const row = await readCard(env, id);
  if (!row) return bad('Card not found', 404);
  if (row.owner_hash !== (await sha256Hex(token))) return bad('This card belongs to someone else', 403);
  await env.DB.prepare('DELETE FROM events WHERE card_id = ?').bind(id).run();
  await env.DB.prepare('DELETE FROM cards WHERE id = ?').bind(id).run();
  await env.FILES.delete(`voice/${id}`);
  await env.FILES.delete(`music/${id}`);
  await env.FILES.delete(`preview/${id}`);
  return json({ ok: true });
}

async function putVoice(env: Env, id: string, request: Request): Promise<Response> {
  const token = ownerToken(request);
  if (!token) return bad('Owner token required', 401);
  const row = await readCard(env, id);
  if (!row) return bad('Card not found', 404);
  if (row.owner_hash !== (await sha256Hex(token))) return bad('This card belongs to someone else', 403);

  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > MAX_VOICE_BYTES) return bad('Voice message is too large', 413);
  const type = (request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  if (!AUDIO_TYPES.has(type)) return bad('Unsupported audio type', 415);

  const body = await request.arrayBuffer();
  if (body.byteLength === 0) return bad('Empty audio');
  if (body.byteLength > MAX_VOICE_BYTES) return bad('Voice message is too large', 413);

  await env.FILES.put(`voice/${id}`, body, {
    httpMetadata: { contentType: type, cacheControl: 'public, max-age=3600' },
  });
  await env.DB.prepare('UPDATE cards SET has_voice = 1, voice_type = ?, updated_at = ? WHERE id = ?')
    .bind(type, Date.now(), id)
    .run();
  return json({ ok: true, bytes: body.byteLength });
}

async function deleteVoice(env: Env, id: string, request: Request): Promise<Response> {
  const token = ownerToken(request);
  if (!token) return bad('Owner token required', 401);
  const row = await readCard(env, id);
  if (!row) return bad('Card not found', 404);
  if (row.owner_hash !== (await sha256Hex(token))) return bad('This card belongs to someone else', 403);
  await env.FILES.delete(`voice/${id}`);
  await env.DB.prepare('UPDATE cards SET has_voice = 0, voice_seconds = 0, voice_type = NULL WHERE id = ?').bind(id).run();
  return json({ ok: true });
}

function parseRange(header: string, size: number): { start: number; end: number } | null {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) return null;
  const [, rawStart, rawEnd] = match;
  if (!rawStart && !rawEnd) return null;
  if (!rawStart) {
    const length = Math.min(Number(rawEnd), size);
    return { start: Math.max(0, size - length), end: size - 1 };
  }
  const start = Number(rawStart);
  const end = rawEnd ? Math.min(Number(rawEnd), size - 1) : size - 1;
  if (!Number.isFinite(start) || start >= size || end < start) return null;
  return { start, end };
}

async function getVoice(env: Env, id: string, request: Request): Promise<Response> {
  return serveAudio(env, `voice/${id}`, request, 'audio/webm', 'No voice message');
}

async function serveAudio(
  env: Env,
  key: string,
  request: Request,
  fallbackType: string,
  missing: string,
): Promise<Response> {
  const head = await env.FILES.head(key);
  if (!head) return bad(missing, 404);
  const type = head.httpMetadata?.contentType ?? fallbackType;
  const rangeHeader = request.headers.get('range');
  const baseHeaders: Record<string, string> = {
    'content-type': type,
    'accept-ranges': 'bytes',
    'cache-control': 'public, max-age=3600',
    'x-content-type-options': 'nosniff',
  };

  if (rangeHeader) {
    const range = parseRange(rangeHeader, head.size);
    if (!range) {
      return new Response(null, {
        status: 416,
        headers: { ...baseHeaders, 'content-range': `bytes */${head.size}` },
      });
    }
    const object = await env.FILES.get(key, {
      range: { offset: range.start, length: range.end - range.start + 1 },
    });
    if (!object) return bad(missing, 404);
    return new Response(object.body, {
      status: 206,
      headers: {
        ...baseHeaders,
        'content-length': String(range.end - range.start + 1),
        'content-range': `bytes ${range.start}-${range.end}/${head.size}`,
      },
    });
  }

  const object = await env.FILES.get(key);
  if (!object) return bad(missing, 404);
  return new Response(object.body, { headers: { ...baseHeaders, 'content-length': String(head.size) } });
}

async function getMusic(env: Env, id: string, request: Request): Promise<Response> {
  return serveAudio(env, `music/${id}`, request, 'audio/mpeg', 'No music');
}

async function putMusic(env: Env, id: string, request: Request): Promise<Response> {
  const token = ownerToken(request);
  if (!token) return bad('Owner token required', 401);
  const row = await readCard(env, id);
  if (!row) return bad('Card not found', 404);
  if (row.owner_hash !== (await sha256Hex(token))) return bad('This card belongs to someone else', 403);

  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > MAX_MUSIC_BYTES) return bad('That music file is too large', 413);
  const type = (request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  if (!MUSIC_TYPES.has(type)) return bad('Unsupported music type', 415);

  const body = await request.arrayBuffer();
  if (body.byteLength === 0) return bad('Empty audio');
  if (body.byteLength > MAX_MUSIC_BYTES) return bad('That music file is too large', 413);
  if (!looksLikeAudio(new Uint8Array(body.slice(0, 16)))) return bad('That file is not audio', 415);

  await env.FILES.put(`music/${id}`, body, {
    httpMetadata: { contentType: type, cacheControl: 'public, max-age=3600' },
  });
  await env.DB.prepare('UPDATE cards SET updated_at = ? WHERE id = ?').bind(Date.now(), id).run();
  return json({ ok: true, bytes: body.byteLength });
}

async function deleteMusic(env: Env, id: string, request: Request): Promise<Response> {
  const token = ownerToken(request);
  if (!token) return bad('Owner token required', 401);
  const row = await readCard(env, id);
  if (!row) return bad('Card not found', 404);
  if (row.owner_hash !== (await sha256Hex(token))) return bad('This card belongs to someone else', 403);
  await env.FILES.delete(`music/${id}`);
  await env.DB.prepare('UPDATE cards SET custom_music = NULL, updated_at = ? WHERE id = ?').bind(Date.now(), id).run();
  return json({ ok: true });
}

async function putPreview(env: Env, id: string, request: Request): Promise<Response> {
  const token = ownerToken(request);
  if (!token) return bad('Owner token required', 401);
  const row = await readCard(env, id);
  if (!row) return bad('Card not found', 404);
  if (row.owner_hash !== (await sha256Hex(token))) return bad('This card belongs to someone else', 403);

  const type = (request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  if (!IMAGE_TYPES.has(type)) return bad('Preview must be PNG or JPEG', 415);
  const body = await request.arrayBuffer();
  if (body.byteLength === 0 || body.byteLength > MAX_PREVIEW_BYTES) return bad('Preview image is too large', 413);

  await env.FILES.put(`preview/${id}`, body, {
    httpMetadata: { contentType: type, cacheControl: 'public, max-age=3600' },
  });
  return json({ ok: true, bytes: body.byteLength });
}

async function getPreview(env: Env, id: string): Promise<Response> {
  const object = await env.FILES.get(`preview/${id}`);
  if (!object) return bad('No preview image', 404);
  return new Response(object.body, {
    headers: {
      'content-type': object.httpMetadata?.contentType ?? 'image/png',
      'cache-control': 'public, max-age=3600',
      'x-content-type-options': 'nosniff',
    },
  });
}

function dayKey(now = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10);
}

async function postEvent(env: Env, id: string, request: Request): Promise<Response> {
  const row = await readCard(env, id);
  if (!row) return bad('Card not found', 404);

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return bad('Invalid JSON body');
  }

  const kind = clean(body.kind, 12);
  if (kind !== 'open' && kind !== 'reaction') return bad('Unknown event');
  const reaction = kind === 'reaction' ? clean(body.reaction, 12) : '';
  if (kind === 'reaction' && !REACTIONS.has(reaction)) return bad('Unknown reaction');

  const now = Date.now();
  const day = dayKey(now);
  const reactions = parseReactions(row.reactions);

  if (kind === 'open') {
    await env.DB.prepare('UPDATE cards SET opened_count = opened_count + 1 WHERE id = ?').bind(id).run();
    const existingToday = await env.DB.prepare("SELECT id FROM events WHERE card_id = ? AND kind = 'open' AND at >= ? LIMIT 1")
      .bind(id, new Date(`${day}T00:00:00.000Z`).getTime())
      .first<{ id: string }>();
    if (!existingToday) {
      await env.DB.prepare('INSERT INTO events (id, card_id, kind, reaction, at) VALUES (?, ?, ?, ?, ?)')
        .bind(crypto.randomUUID(), id, 'open', null, now)
        .run();
    }
  } else {
    reactions[reaction] = (reactions[reaction] ?? 0) + 1;
    await env.DB.prepare('UPDATE cards SET reactions = ? WHERE id = ?').bind(JSON.stringify(reactions), id).run();
    const existingToday = await env.DB.prepare(
      "SELECT id FROM events WHERE card_id = ? AND kind = 'reaction' AND reaction = ? AND at >= ? LIMIT 1",
    )
      .bind(id, reaction, new Date(`${day}T00:00:00.000Z`).getTime())
      .first<{ id: string }>();
    if (!existingToday) {
      await env.DB.prepare('INSERT INTO events (id, card_id, kind, reaction, at) VALUES (?, ?, ?, ?, ?)')
        .bind(crypto.randomUUID(), id, 'reaction', reaction, now)
        .run();
    }
  }

  const fresh = await readCard(env, id);
  return json({
    ok: true,
    openedCount: fresh?.opened_count ?? 0,
    reactions: parseReactions(fresh?.reactions ?? null),
  });
}

async function getActivity(env: Env, id: string, request: Request): Promise<Response> {
  const token = ownerToken(request);
  if (!token) return bad('Owner token required', 401);
  const row = await readCard(env, id);
  if (!row) return bad('Card not found', 404);
  if (row.owner_hash !== (await sha256Hex(token))) return bad('This card belongs to someone else', 403);

  const events = await env.DB.prepare(
    'SELECT id, kind, reaction, at FROM events WHERE card_id = ? ORDER BY at DESC LIMIT 50',
  )
    .bind(id)
    .all<EventRow>();
  return json({
    ok: true,
    openedCount: row.opened_count,
    reactions: parseReactions(row.reactions),
    events: events.results.map((event) => ({
      id: event.id,
      kind: event.kind,
      reaction: event.reaction,
      at: event.at,
    })),
  });
}

/* ----------------------------------------------------------------- OG page */

const OG_LOCALE: Record<string, string> = {
  en: 'en_US',
  es: 'es_ES',
  fr: 'fr_FR',
  pt: 'pt_PT',
  hi: 'hi_IN',
};

const OG_COPY: Record<string, { for: (name: string) => string; description: (name: string) => string }> = {
  en: {
    for: (name) => `For ${name}`,
    description: (name) => `An enchanted greeting card for ${name}. Open it and feel the magic.`,
  },
  es: {
    for: (name) => `Para ${name}`,
    description: (name) => `Una tarjeta encantada para ${name}. Ábrela y siente la magia.`,
  },
  fr: {
    for: (name) => `Pour ${name}`,
    description: (name) => `Une carte enchantée pour ${name}. Ouvrez-la et ressentez la magie.`,
  },
  pt: {
    for: (name) => `Para ${name}`,
    description: (name) => `Um cartão encantado para ${name}. Abra e sinta a magia.`,
  },
  hi: {
    for: (name) => `${name} के लिए`,
    description: (name) => `${name} के लिए एक जादुई कार्ड। इसे खोलें और जादू महसूस करें।`,
  },
};

async function cardPage(env: Env, id: string, request: Request): Promise<Response> {
  const row = await readCard(env, id);
  const indexResponse = await env.ASSETS.fetch(new Request(new URL('/index.html', request.url).toString()));
  let html = await indexResponse.text();

  if (row) {
    const locale = OG_COPY[row.lang] ? row.lang : 'en';
    const copy = OG_COPY[locale];
    const origin = new URL(request.url).origin;
    const title = `${copy.for(row.recipient)} · MAGIC MOMENTS`;
    const description = copy.description(row.recipient);
    const image = (await env.FILES.head(`preview/${id}`))
      ? `${origin}/api/cards/${id}/preview?v=${row.updated_at}`
      : `${origin}/og/cover.jpg`;
    const url = `${origin}/c/${id}`;

    const tags = [
      `<meta name="description" content="${escapeHtml(description)}" />`,
      `<meta property="og:site_name" content="MAGIC MOMENTS" />`,
      `<meta property="og:type" content="website" />`,
      `<meta property="og:url" content="${escapeHtml(url)}" />`,
      `<meta property="og:title" content="${escapeHtml(title)}" />`,
      `<meta property="og:description" content="${escapeHtml(description)}" />`,
      `<meta property="og:image" content="${escapeHtml(image)}" />`,
      `<meta property="og:image:alt" content="${escapeHtml(`A MAGIC MOMENTS card for ${row.recipient}`)}" />`,
      `<meta property="og:image:width" content="1080" />`,
      `<meta property="og:image:height" content="1080" />`,
      `<meta property="og:locale" content="${OG_LOCALE[locale]}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
      `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
      `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
      `<meta name="twitter:image" content="${escapeHtml(image)}" />`,
      `<link rel="canonical" href="${escapeHtml(url)}" />`,
    ].join('\n    ');

    /* Replace, rather than duplicate: crawlers use the first og:* value they
       meet, so the generic site tags must be removed before the card tags go in. */
    html = html
      .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`)
      .replace(/<html lang="[^"]*">/, `<html lang="${locale}">`)
      .replace(/\s*<meta\s+name="description"[\s\S]*?\/>/g, '')
      .replace(/\s*<meta\s+property="og:[^"]+"[\s\S]*?\/>/g, '')
      .replace(/\s*<meta\s+name="twitter:[^"]+"[\s\S]*?\/>/g, '')
      .replace(/\s*<link\s+rel="canonical"[^>]*>/g, '')
      .replace(/<\/head>/, `    ${tags}\n  </head>`);
  }

  return new Response(html, {
    status: row ? 200 : 404,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=60',
      'x-content-type-options': 'nosniff',
    },
  });
}

/* -------------------------------------------------------------------- fetch */

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (path.startsWith('/api/')) {
      if (path === '/api/health') {
        try {
          await ensureSchema(env);
          return json({ ok: true, storage: 'd1+r2' });
        } catch (error) {
          return json({ ok: false, error: String(error) }, 500);
        }
      }

      if (path === '/api/media') {
        if (request.method !== 'POST') return bad('Method not allowed', 405);
        try {
          return await putMedia(env, request);
        } catch (error) {
          console.error('media error', error);
          return json({ error: 'Upload failed' }, 500);
        }
      }

      const media = /^\/api\/media\/([a-f0-9]{32,64}\.(?:jpg|png|webp))$/.exec(path);
      if (media) {
        if (request.method !== 'GET' && request.method !== 'HEAD') return bad('Method not allowed', 405);
        try {
          return await getMedia(env, media[1]);
        } catch (error) {
          console.error('media read error', error);
          return json({ error: 'Unavailable' }, 500);
        }
      }

      const match = /^\/api\/cards\/([A-Za-z0-9-]{8,64})(\/voice|\/music|\/preview|\/events|\/activity)?$/.exec(path);
      if (!match) return bad('Not found', 404);
      const [, id, action] = match;

      try {
        await ensureSchema(env);
        if (!action) {
          if (request.method === 'GET' || request.method === 'HEAD') return getCard(env, id);
          if (request.method === 'PUT') return putCard(env, id, request);
          if (request.method === 'DELETE') return deleteCard(env, id, request);
          return bad('Method not allowed', 405);
        }
        if (action === '/voice') {
          if (request.method === 'PUT') return putVoice(env, id, request);
          if (request.method === 'DELETE') return deleteVoice(env, id, request);
          if (request.method === 'GET' || request.method === 'HEAD') return getVoice(env, id, request);
          return bad('Method not allowed', 405);
        }
        if (action === '/music') {
          if (request.method === 'PUT') return putMusic(env, id, request);
          if (request.method === 'DELETE') return deleteMusic(env, id, request);
          if (request.method === 'GET' || request.method === 'HEAD') return getMusic(env, id, request);
          return bad('Method not allowed', 405);
        }
        if (action === '/preview') {
          if (request.method === 'PUT') return putPreview(env, id, request);
          if (request.method === 'GET' || request.method === 'HEAD') return getPreview(env, id);
          return bad('Method not allowed', 405);
        }
        if (action === '/events') {
          if (request.method !== 'POST') return bad('Method not allowed', 405);
          return postEvent(env, id, request);
        }
        if (action === '/activity') {
          if (request.method !== 'GET') return bad('Method not allowed', 405);
          return getActivity(env, id, request);
        }
      } catch (error) {
        console.error('api error', error);
        return json({ error: 'Server error' }, 500);
      }
    }

    const page = /^\/c\/([A-Za-z0-9-]{8,64})$/.exec(path);
    if (page) {
      try {
        await ensureSchema(env);
        return await cardPage(env, page[1], request);
      } catch (error) {
        console.error('card page error', error);
        return new Response('Card unavailable', { status: 500 });
      }
    }

    const asset = await env.ASSETS.fetch(request);
    if (asset.status !== 404) return asset;

    if (request.method === 'GET' || request.method === 'HEAD') {
      const accept = request.headers.get('accept') ?? '';
      if (accept.includes('text/html')) {
        const fallback = await env.ASSETS.fetch(new Request(new URL('/index.html', request.url).toString()));
        return new Response(fallback.body, {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
        });
      }
    }
    return new Response('Not found', { status: 404 });
  },
};
