import type { CardMusic } from '../types';

/**
 * Personal music: the sender's own file, kept beside the card. The bytes are
 * stored with the card (this device first, the backend once shared) and the
 * card only carries this small label, so a shared link stays a link.
 */
export const MAX_MUSIC_BYTES = 16 * 1024 * 1024;
/** Ten minutes is far longer than any greeting card needs. */
export const MAX_MUSIC_SECONDS = 600;

export const MUSIC_ACCEPT =
  'audio/mpeg,audio/mp3,audio/wav,audio/x-wav,audio/mp4,audio/x-m4a,audio/aac,audio/ogg,audio/webm';

const MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/mp4',
  'audio/x-m4a',
  'audio/m4a',
  'audio/aac',
  'audio/ogg',
  'audio/webm',
]);

/** Some phones report an empty file type, so the extension decides too. */
const EXTENSION_TYPES: Record<string, string> = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  m4a: 'audio/mp4',
  mp4: 'audio/mp4',
  aac: 'audio/aac',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
};

export type MusicError = 'type' | 'size' | 'long' | 'read' | 'store';

export function musicMime(file: Pick<File, 'type' | 'name'>): string | null {
  const declared = (file.type || '').split(';')[0].trim().toLowerCase();
  if (MIME_TYPES.has(declared)) return declared;
  const extension = /\.([a-z0-9]+)$/i.exec(file.name)?.[1]?.toLowerCase();
  if (extension && EXTENSION_TYPES[extension]) return EXTENSION_TYPES[extension];
  return null;
}

export function normalizeMusic(raw: unknown): CardMusic | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Partial<CardMusic>;
  if (typeof value.name !== 'string' || !value.name.trim()) return null;
  const mime = typeof value.mime === 'string' ? value.mime.split(';')[0].trim().toLowerCase() : '';
  if (!MIME_TYPES.has(mime)) return null;
  const seconds = Number(value.seconds);
  return {
    name: value.name.trim().slice(0, 80),
    seconds: Number.isFinite(seconds) ? Math.max(0, Math.min(MAX_MUSIC_SECONDS, Math.round(seconds))) : 0,
    mime,
  };
}

/** Reads a track's length without decoding the whole file. */
function readDuration(blob: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const audio = new Audio();
    const finish = (seconds: number) => {
      URL.revokeObjectURL(url);
      audio.removeAttribute('src');
      resolve(seconds);
    };
    const timer = window.setTimeout(() => finish(0), 8000);
    audio.preload = 'metadata';
    audio.addEventListener('loadedmetadata', () => {
      window.clearTimeout(timer);
      finish(Number.isFinite(audio.duration) ? audio.duration : 0);
    });
    audio.addEventListener('error', () => {
      window.clearTimeout(timer);
      finish(-1);
    });
    audio.src = url;
  });
}

/**
 * Validates a chosen file and returns it ready to keep. Nothing is re-encoded:
 * the sender's own track stays exactly as they chose it.
 */
export async function prepareMusic(
  file: File,
): Promise<{ blob: Blob; music: CardMusic; url: string } | { error: MusicError }> {
  const mime = musicMime(file);
  if (!mime) return { error: 'type' };
  if (file.size === 0) return { error: 'read' };
  if (file.size > MAX_MUSIC_BYTES) return { error: 'size' };

  const seconds = await readDuration(file);
  if (seconds < 0) return { error: 'read' };
  if (seconds > MAX_MUSIC_SECONDS) return { error: 'long' };

  const name = file.name.replace(/\.[a-z0-9]+$/i, '').trim().slice(0, 80) || 'My music';
  return {
    blob: file,
    music: { name, seconds: Math.round(seconds), mime },
    url: URL.createObjectURL(file),
  };
}

export function formatMusicLength(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
