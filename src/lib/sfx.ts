import type { TKey } from '../i18n/translations';

/**
 * The MAGIC MOMENTS sound-effect set.
 *
 * Thirty short, original effects synthesised with the Web Audio API — the same
 * approach the soundtrack library uses, so there is nothing to license, nothing
 * to download and nothing to cache on the device. They are deliberately quiet
 * (peak well under the music), and the whole set is muted while a voice note is
 * playing so a recording is never talked over.
 */

export type SfxName =
  | 'pixie-dust'
  | 'magic-chimes'
  | 'fairy-bells'
  | 'fairy-wings'
  | 'book-open'
  | 'page-turn'
  | 'soft-whoosh'
  | 'celebration-sparkle'
  | 'gentle-applause'
  | 'nature-ambience'
  | 'soft-notification'
  | 'harp-gliss'
  | 'wand-tap'
  | 'star-pop'
  | 'twinkle-gather'
  | 'envelope-open'
  | 'wax-seal'
  | 'music-box-tick'
  | 'jingle-bells'
  | 'sleigh-swoosh'
  | 'candle-flicker'
  | 'heartbeat'
  | 'water-drop'
  | 'wind-chime'
  | 'birds-morning'
  | 'stream-babble'
  | 'paper-close'
  | 'velvet-swoosh'
  | 'confetti-burst'
  | 'sparkle-rain';

interface Tone {
  /** 'noise' plays the shared white-noise buffer through the same envelope. */
  wave: OscillatorType | 'noise';
  freq: number;
  /** Optional glide target in Hz. */
  to?: number;
  /** Offset from the start of the effect, in seconds. */
  at: number;
  dur: number;
  gain: number;
  filter?: 'lowpass' | 'highpass' | 'bandpass';
  cutoff?: number;
  q?: number;
  pan?: number;
}

const midi = (note: number): number => 440 * Math.pow(2, (note - 69) / 12);

const sparkleRun = (start: number, notes: number[], step: number, gain = 0.16, dur = 0.3): Tone[] =>
  notes.map((note, index) => ({
    wave: 'sine' as const,
    freq: midi(note),
    at: start + index * step,
    dur,
    gain,
    pan: (index % 2 === 0 ? -0.25 : 0.25),
  }));

/* A band-passed noise band carries far less energy than an oscillator, so the
   airy, papery and applause effects need a louder write to sit beside the tones. */
const NOISE_LIFT = 4;

const noiseSweep = (at: number, dur: number, from: number, to: number, gain: number, q = 1.2): Tone => ({
  wave: 'noise',
  freq: from,
  to,
  at,
  dur,
  gain: gain * NOISE_LIFT,
  filter: 'bandpass',
  cutoff: (from + to) / 2,
  q,
});

export const SFX: Record<SfxName, Tone[]> = {
  /* 1 — a handful of dust catching the light */
  'pixie-dust': [
    ...sparkleRun(0, [88, 91, 95, 98, 100], 0.05, 0.11, 0.22),
    noiseSweep(0.02, 0.5, 4200, 7200, 0.03, 2.4),
  ],
  /* 2 — magic chimes, the house "something happened" sound */
  'magic-chimes': [
    ...sparkleRun(0, [84, 88, 91, 96], 0.09, 0.14, 0.55),
    { wave: 'triangle', freq: midi(72), at: 0.02, dur: 0.8, gain: 0.05 },
  ],
  /* 3 — gentle fairy bells */
  'fairy-bells': [
    ...sparkleRun(0, [91, 95, 98], 0.14, 0.12, 0.7),
    noiseSweep(0.1, 0.4, 5000, 8000, 0.02, 3),
  ],
  /* 4 — wings, two soft beats of air */
  'fairy-wings': [
    noiseSweep(0, 0.16, 900, 2200, 0.05, 1.4),
    noiseSweep(0.22, 0.16, 1100, 2600, 0.05, 1.4),
    noiseSweep(0.44, 0.2, 800, 2000, 0.04, 1.4),
  ],
  /* 5 — the cover lifting */
  'book-open': [
    noiseSweep(0, 0.35, 300, 1500, 0.07, 0.9),
    { wave: 'sine', freq: 120, to: 70, at: 0.12, dur: 0.3, gain: 0.12 },
  ],
  /* 6 — a page turning */
  'page-turn': [noiseSweep(0, 0.32, 1200, 3400, 0.06, 0.8), { wave: 'sine', freq: 180, at: 0.3, dur: 0.12, gain: 0.05 }],
  /* 7 — a soft whoosh */
  'soft-whoosh': [noiseSweep(0, 0.7, 320, 1800, 0.055, 0.7)],
  /* 8 — celebration sparkle */
  'celebration-sparkle': [
    ...sparkleRun(0, [79, 84, 88, 91, 96], 0.07, 0.13, 0.4),
    noiseSweep(0.05, 0.7, 3000, 8000, 0.03, 2.6),
  ],
  /* 9 — gentle applause, never a stadium */
  'gentle-applause': Array.from({ length: 9 }, (_, index) => ({
    wave: 'noise' as const,
    freq: 1800,
    at: index * 0.075 + (index % 3) * 0.012,
    dur: 0.06,
    gain: 0.22 - index * 0.01,
    filter: 'bandpass' as const,
    cutoff: 1900,
    q: 1.6,
    pan: index % 2 === 0 ? -0.3 : 0.3,
  })),
  /* 10 — meadow air and two distant birds */
  'nature-ambience': [
    noiseSweep(0, 2.2, 400, 900, 0.05, 0.6),
    { wave: 'sine', freq: 2600, to: 3400, at: 0.4, dur: 0.12, gain: 0.04 },
    { wave: 'sine', freq: 3200, to: 2400, at: 0.55, dur: 0.1, gain: 0.035 },
    { wave: 'sine', freq: 2800, to: 3600, at: 1.3, dur: 0.1, gain: 0.03 },
  ],
  /* 11 — a soft notification */
  'soft-notification': [
    { wave: 'sine', freq: midi(88), at: 0, dur: 0.28, gain: 0.11 },
    { wave: 'sine', freq: midi(93), at: 0.12, dur: 0.4, gain: 0.09 },
  ],
  /* 12 — a harp gliss */
  'harp-gliss': sparkleRun(0, [72, 74, 76, 79, 81, 84, 86, 88], 0.055, 0.1, 0.6),
  /* 13 — the wand tapping the page */
  'wand-tap': [
    { wave: 'triangle', freq: 240, to: 140, at: 0, dur: 0.12, gain: 0.13 },
    noiseSweep(0.04, 0.4, 3500, 7500, 0.03, 2.6),
  ],
  /* 14 — a star popping */
  'star-pop': [
    { wave: 'sine', freq: 1400, to: 320, at: 0, dur: 0.18, gain: 0.12 },
    noiseSweep(0, 0.18, 2500, 6000, 0.03, 2),
  ],
  /* 15 — twinkles gathering */
  'twinkle-gather': [
    noiseSweep(0, 0.9, 1200, 5200, 0.05, 1.6),
    ...sparkleRun(0.35, [91, 95, 98, 100], 0.09, 0.1, 0.35),
  ],
  /* 16 — an envelope opening */
  'envelope-open': [noiseSweep(0, 0.28, 900, 2600, 0.06, 0.9), { wave: 'sine', freq: 140, at: 0.02, dur: 0.2, gain: 0.06 }],
  /* 17 — a wax seal pressed */
  'wax-seal': [
    { wave: 'sine', freq: 90, to: 60, at: 0, dur: 0.25, gain: 0.14 },
    noiseSweep(0.02, 0.22, 500, 1400, 0.05, 1.1),
  ],
  /* 18 — the tick of a music box */
  'music-box-tick': [
    { wave: 'triangle', freq: 2200, at: 0, dur: 0.05, gain: 0.07 },
    { wave: 'triangle', freq: 1900, at: 0.16, dur: 0.05, gain: 0.05 },
  ],
  /* 19 — small bells */
  'jingle-bells': Array.from({ length: 6 }, (_, index) => ({
    wave: 'sine' as const,
    freq: midi(96 + (index % 3) * 2),
    at: index * 0.06,
    dur: 0.35,
    gain: 0.07 - index * 0.005,
    pan: index % 2 === 0 ? -0.25 : 0.25,
  })),
  /* 20 — a sleigh passing */
  'sleigh-swoosh': [
    noiseSweep(0, 0.9, 600, 2400, 0.05, 0.8),
    ...sparkleRun(0.25, [91, 96, 98], 0.12, 0.07, 0.4),
  ],
  /* 21 — a candle catching */
  'candle-flicker': [noiseSweep(0, 0.35, 700, 1300, 0.045, 0.9), noiseSweep(0.4, 0.3, 800, 1400, 0.03, 0.9)],
  /* 22 — two heartbeats */
  'heartbeat': [
    { wave: 'sine', freq: 62, to: 44, at: 0, dur: 0.22, gain: 0.16 },
    { wave: 'sine', freq: 58, to: 40, at: 0.3, dur: 0.26, gain: 0.13 },
  ],
  /* 23 — a single drop */
  'water-drop': [
    { wave: 'sine', freq: 700, to: 1500, at: 0, dur: 0.12, gain: 0.1 },
    { wave: 'sine', freq: 1500, to: 900, at: 0.12, dur: 0.2, gain: 0.05 },
  ],
  /* 24 — chimes in the wind */
  'wind-chime': [
    ...sparkleRun(0, [88, 91, 93, 96], 0.13, 0.08, 0.9),
    noiseSweep(0, 1.1, 500, 1400, 0.025, 0.7),
  ],
  /* 25 — morning birds */
  'birds-morning': [
    { wave: 'sine', freq: 2400, to: 3600, at: 0, dur: 0.09, gain: 0.05 },
    { wave: 'sine', freq: 3000, to: 2200, at: 0.13, dur: 0.08, gain: 0.045 },
    { wave: 'sine', freq: 2600, to: 3800, at: 0.42, dur: 0.1, gain: 0.05 },
    noiseSweep(0, 1.2, 600, 1200, 0.02, 0.6),
  ],
  /* 26 — a stream */
  'stream-babble': Array.from({ length: 8 }, (_, index) => ({
    wave: 'noise' as const,
    freq: 1200,
    at: index * 0.16,
    dur: 0.14,
    gain: 0.16 + (index % 3) * 0.03,
    filter: 'bandpass' as const,
    cutoff: 1100 + (index % 4) * 260,
    q: 2.2,
    pan: index % 2 === 0 ? -0.2 : 0.2,
  })),
  /* 27 — the book closing */
  'paper-close': [
    noiseSweep(0, 0.3, 1600, 500, 0.06, 0.9),
    { wave: 'sine', freq: 110, to: 70, at: 0.16, dur: 0.24, gain: 0.12 },
  ],
  /* 28 — a velvet curtain */
  'velvet-swoosh': [noiseSweep(0, 0.65, 260, 900, 0.05, 0.6)],
  /* 29 — confetti burst */
  'confetti-burst': [
    { wave: 'sine', freq: 900, to: 200, at: 0, dur: 0.14, gain: 0.1 },
    noiseSweep(0, 0.5, 1500, 6500, 0.05, 1.2),
    ...sparkleRun(0.12, [84, 88, 91, 96], 0.06, 0.09, 0.3),
  ],
  /* 30 — sparkles falling */
  'sparkle-rain': sparkleRun(0, [100, 96, 93, 91, 88, 84], 0.09, 0.08, 0.45),
};

export interface SfxMeta {
  id: SfxName;
  labelKey: TKey;
}

/** How the set is presented wherever effects can be switched on and off. */
export const SFX_GROUPS: { titleKey: TKey; items: SfxName[] }[] = [
  { titleKey: 'create.sfxSparkle', items: ['pixie-dust', 'magic-chimes', 'fairy-bells', 'celebration-sparkle', 'sparkle-rain', 'star-pop', 'twinkle-gather', 'wand-tap'] },
  { titleKey: 'create.sfxBook', items: ['book-open', 'page-turn', 'paper-close', 'envelope-open', 'wax-seal', 'soft-whoosh', 'velvet-swoosh', 'sleigh-swoosh'] },
  { titleKey: 'create.sfxSoft', items: ['soft-notification', 'music-box-tick', 'heartbeat', 'water-drop', 'candle-flicker', 'gentle-applause', 'confetti-burst', 'harp-gliss', 'fairy-wings', 'jingle-bells', 'wind-chime'] },
  { titleKey: 'create.sfxNature', items: ['nature-ambience', 'birds-morning', 'stream-babble'] },
];

const PREF_KEY = 'magic-moments.sfx';
const MIN_GAP_MS = 140;

class SoundEffects {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private lastPlayed = new Map<SfxName, number>();
  private held = 0;
  private enabled = readPref();
  private volume = 0.5;
  private listeners = new Set<(enabled: boolean) => void>();

  get isEnabled(): boolean {
    return this.enabled;
  }

  setEnabled(value: boolean): void {
    this.enabled = value;
    try {
      window.localStorage.setItem(PREF_KEY, value ? 'on' : 'off');
    } catch {
      /* private mode: the choice simply lasts for this visit */
    }
    for (const listener of this.listeners) listener(value);
  }

  toggle(): boolean {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  subscribe(listener: (enabled: boolean) => void): () => void {
    this.listeners.add(listener);
    listener(this.enabled);
    return () => this.listeners.delete(listener);
  }

  /** A voice note is speaking: stay completely quiet until released. */
  hold(): void {
    this.held += 1;
  }

  release(): void {
    this.held = Math.max(0, this.held - 1);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!this.ctx) {
      this.ctx = new Ctor();
      this.out = this.ctx.createGain();
      this.out.gain.value = this.volume;
      this.out.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  private noiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noise) return this.noise;
    const length = Math.floor(ctx.sampleRate * 2);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let index = 0; index < length; index += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[index] = last * 3.2;
    }
    this.noise = buffer;
    return buffer;
  }

  play(name: SfxName): void {
    if (!this.enabled || this.held > 0) return;
    const now = Date.now();
    if (now - (this.lastPlayed.get(name) ?? 0) < MIN_GAP_MS) return;
    this.lastPlayed.set(name, now);

    const ctx = this.ensureContext();
    if (!ctx || !this.out) return;
    const tones = SFX[name];
    if (!tones) return;

    const start = ctx.currentTime + 0.02;
    for (const tone of tones) {
      const gain = ctx.createGain();
      const peak = tone.gain;
      const at = start + tone.at;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.linearRampToValueAtTime(peak, at + Math.min(0.03, tone.dur * 0.3));
      gain.gain.exponentialRampToValueAtTime(0.0001, at + tone.dur);

      let chain: AudioNode = gain;
      if (tone.filter) {
        const filter = ctx.createBiquadFilter();
        filter.type = tone.filter;
        filter.frequency.value = tone.cutoff ?? tone.freq;
        filter.Q.value = tone.q ?? 1;
        gain.connect(filter);
        chain = filter;
      }

      if (tone.pan !== undefined && ctx.createStereoPanner) {
        const panner = ctx.createStereoPanner();
        panner.pan.value = tone.pan;
        chain.connect(panner);
        panner.connect(this.out);
      } else {
        chain.connect(this.out);
      }

      if (tone.wave === 'noise') {
        const source = ctx.createBufferSource();
        source.buffer = this.noiseBuffer(ctx);
        source.loop = true;
        if (tone.to) {
          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(tone.freq, at);
          filter.frequency.exponentialRampToValueAtTime(tone.to, at + tone.dur);
          filter.Q.value = tone.q ?? 1;
          source.connect(filter);
          filter.connect(gain);
        } else {
          source.connect(gain);
        }
        source.start(at);
        source.stop(at + tone.dur + 0.05);
      } else {
        const osc = ctx.createOscillator();
        osc.type = tone.wave;
        osc.frequency.setValueAtTime(tone.freq, at);
        if (tone.to) osc.frequency.exponentialRampToValueAtTime(tone.to, at + tone.dur);
        osc.connect(gain);
        osc.start(at);
        osc.stop(at + tone.dur + 0.05);
      }
    }
  }

  /** Plays only if the effect set is on and nothing is speaking. */
  cue(name: SfxName): void {
    this.play(name);
  }
}

function readPref(): boolean {
  try {
    return window.localStorage.getItem(PREF_KEY) !== 'off';
  } catch {
    return true;
  }
}

export const sfx = new SoundEffects();

export const SFX_COUNT = Object.keys(SFX).length;
