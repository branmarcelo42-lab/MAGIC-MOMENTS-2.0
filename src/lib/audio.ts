import { trackOf } from '../data/music';
import { createMix, loopSeconds, scheduleTrack } from './synth';
import type { SoundtrackId } from '../types';

/* ------------------------------------------------------------------ music box */

type MusicListener = (id: SoundtrackId) => void;

class MusicBox {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer: number | null = null;
  private current: SoundtrackId = 'none';
  private volume = 0.7;
  /* A voice message borrows the room: music steps back, then returns. */
  private ducked = false;
  private static readonly DUCK = 0.22;
  private listeners = new Set<MusicListener>();

  subscribe(listener: MusicListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    for (const listener of this.listeners) listener(this.current);
  }

  get playing(): SoundtrackId {
    return this.current;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!this.ctx) this.ctx = new Ctor();
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  setVolume(value: number): void {
    this.volume = Math.min(1, Math.max(0, value));
    this.applyGain(0.05);
  }

  /** The gain the music should actually use right now. */
  private get liveVolume(): number {
    return this.ducked ? this.volume * MusicBox.DUCK : this.volume;
  }

  private applyGain(glide = 0.12): void {
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.liveVolume, this.ctx.currentTime, glide);
    }
  }

  /** Lower the music under a voice message without forgetting the listener's level. */
  duck(): void {
    this.ducked = true;
    this.applyGain();
  }

  /** Restore exactly the volume the music had before the voice spoke. */
  unduck(): void {
    if (!this.ducked) return;
    this.ducked = false;
    this.applyGain();
  }

  get isDucked(): boolean {
    return this.ducked;
  }

  play(id: SoundtrackId): void {
    if (id === 'none') {
      this.stop();
      return;
    }
    const track = trackOf(id);
    const ctx = this.ensureContext();
    if (!track || !ctx) return;
    if (this.current === id) return;
    this.stop(true);
    this.current = id;

    /* A volume node the player and the voice-ducking can share; the instrument
       mix (partials, room, compression) sits underneath it. */
    this.master = ctx.createGain();
    this.master.gain.value = this.liveVolume;
    this.master.connect(ctx.destination);
    const mix = createMix(ctx, this.master);

    const seconds = loopSeconds(track);
    const loop = () => {
      if (this.current !== id) return;
      scheduleTrack(ctx, track, mix, ctx.currentTime + 0.09);
      this.timer = window.setTimeout(loop, Math.max(400, seconds * 1000 - 120));
    };
    loop();
    this.notify();
  }

  stop(silent = false): void {
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.05);
      const oldMaster = this.master;
      window.setTimeout(() => oldMaster.disconnect(), 400);
      this.master = null;
    }
    const was = this.current;
    this.current = 'none';
    if (!silent && was !== 'none') this.notify();
  }

  toggle(id: SoundtrackId): void {
    if (this.current === id) this.stop();
    else this.play(id);
  }
}

export const musicBox = new MusicBox();

/* ---------------------------------------------------------------- recording */

export type RecordingErrorCode = 'unsupported' | 'denied' | 'failed';

export class RecordingError extends Error {
  code: RecordingErrorCode;

  constructor(code: RecordingErrorCode, message?: string) {
    super(message ?? code);
    this.code = code;
    this.name = 'RecordingError';
  }
}

export interface ActiveRecording {
  stop: () => Promise<{ blob: Blob; seconds: number; mime: string }>;
  cancel: () => void;
}

const PREFERRED_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4;codecs=mp4a.40.2',
  'audio/mp4',
  'audio/ogg;codecs=opus',
];

export function recordingSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof MediaRecorder !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia
  );
}

export async function startRecording(): Promise<ActiveRecording> {
  if (!recordingSupported()) throw new RecordingError('unsupported');

  let stream: MediaStream;
  try {
    // A blocked or silently-dismissed permission prompt can leave getUserMedia
    // pending forever, so it is raced against a bounded wait.
    stream = await new Promise<MediaStream>((resolve, reject) => {
      let settled = false;
      const timer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        reject(new RecordingError('denied'));
      }, 12_000);

      navigator.mediaDevices
        .getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
        .then((granted) => {
          if (settled) {
            granted.getTracks().forEach((track) => track.stop());
            return;
          }
          settled = true;
          window.clearTimeout(timer);
          resolve(granted);
        })
        .catch((error: unknown) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          const name = (error as DOMException)?.name;
          reject(new RecordingError(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'failed'));
        });
    });
  } catch (error) {
    throw error instanceof RecordingError ? error : new RecordingError('failed');
  }

  const mime = PREFERRED_TYPES.find((type) => MediaRecorder.isTypeSupported(type)) ?? '';
  let recorder: MediaRecorder;
  try {
    recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
  } catch {
    stream.getTracks().forEach((track) => track.stop());
    throw new RecordingError('unsupported');
  }

  const chunks: BlobPart[] = [];
  const startedAt = performance.now();
  recorder.addEventListener('dataavailable', (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  });
  recorder.start(250);

  const teardown = () => stream.getTracks().forEach((track) => track.stop());

  return {
    stop: () =>
      new Promise((resolve, reject) => {
        const finish = () => {
          teardown();
          const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
          resolve({
            blob,
            seconds: Math.max(1, Math.round((performance.now() - startedAt) / 1000)),
            mime: recorder.mimeType || 'audio/webm',
          });
        };
        recorder.addEventListener('stop', finish, { once: true });
        recorder.addEventListener('error', () => {
          teardown();
          reject(new RecordingError('failed'));
        }, { once: true });
        try {
          recorder.stop();
        } catch {
          teardown();
          reject(new RecordingError('failed'));
        }
      }),
    cancel: () => {
      try {
        if (recorder.state !== 'inactive') recorder.stop();
      } catch {
        /* already stopped */
      }
      teardown();
    },
  };
}

/* ------------------------------------------------------- card audio storage */

/**
 * Voice messages and personal music live in IndexedDB (they can be megabytes),
 * with a memory fallback for private windows. Playback URLs are object URLs, so
 * nothing is ever base64-bloated into the saved card.
 */
const DB_NAME = 'magic-moments-media';
const DB_VERSION = 2;
const VOICE_STORE = 'voice';
const MUSIC_STORE = 'music';
const voiceFallback = new Map<string, Blob>();
const musicFallback = new Map<string, Blob>();

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(VOICE_STORE)) db.createObjectStore(VOICE_STORE);
      if (!db.objectStoreNames.contains(MUSIC_STORE)) db.createObjectStore(MUSIC_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}

async function withStore<T>(
  storeName: string,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    const tx = db.transaction(storeName, mode);
    const request = run(tx.objectStore(storeName));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
    tx.oncomplete = () => db.close();
  });
}

export async function putVoice(id: string, blob: Blob): Promise<void> {
  voiceFallback.set(id, blob);
  await withStore(VOICE_STORE, 'readwrite', (store) => store.put(blob, id));
}

export async function getVoice(id: string): Promise<Blob | null> {
  const fromDb = await withStore<Blob>(VOICE_STORE, 'readonly', (store) => store.get(id) as IDBRequest<Blob>);
  if (fromDb) return fromDb;
  return voiceFallback.get(id) ?? null;
}

export async function deleteVoice(id: string): Promise<void> {
  voiceFallback.delete(id);
  await withStore(VOICE_STORE, 'readwrite', (store) => store.delete(id));
}

export async function putMusic(id: string, blob: Blob): Promise<void> {
  musicFallback.set(id, blob);
  await withStore(MUSIC_STORE, 'readwrite', (store) => store.put(blob, id));
}

export async function getMusic(id: string): Promise<Blob | null> {
  const fromDb = await withStore<Blob>(MUSIC_STORE, 'readonly', (store) => store.get(id) as IDBRequest<Blob>);
  if (fromDb) return fromDb;
  return musicFallback.get(id) ?? null;
}

export async function deleteMusic(id: string): Promise<void> {
  musicFallback.delete(id);
  await withStore(MUSIC_STORE, 'readwrite', (store) => store.delete(id));
}
