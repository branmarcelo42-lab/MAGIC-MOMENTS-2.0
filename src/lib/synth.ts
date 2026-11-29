import type { Track } from '../data/music';

/**
 * The shared instrument engine.
 *
 * Every soundtrack in MAGIC MOMENTS is an original composition, not a
 * recording. This module turns the note data in `data/music.ts` into music with
 * a real instrument patch: several tuned partials, a proper envelope, vibrato,
 * stereo placement, a convolution room and gentle bus compression. The same
 * scheduler feeds the live music box and the offline video export, so both
 * render the identical arrangement.
 */

export type Instrument =
  | 'piano'
  | 'musicbox'
  | 'bells'
  | 'strings'
  | 'harp'
  | 'organ'
  | 'celebration';

interface Partial {
  ratio: number;
  gain: number;
  type: OscillatorType;
  /** Fine detune in cents, for warmth and stereo-free chorusing. */
  detune?: number;
}

interface Patch {
  partials: Partial[];
  attack: number;
  decay: number;
  sustain: number;
  release: number;
  cutoff: number;
  reverb: number;
  vibrato?: { rate: number; depth: number };
}

/**
 * The house instrument voices. Piano and harp are struck strings, the music box
 * and bells are metal tines, strings and organ are bowed or blown and hold their
 * note, and the celebration voice is a bright piano with a glockenspiel shimmer.
 */
const PATCHES: Record<Instrument, Patch> = {
  piano: {
    partials: [
      { ratio: 1, gain: 1, type: 'triangle' },
      { ratio: 2.001, gain: 0.34, type: 'sine', detune: 2 },
      { ratio: 3.002, gain: 0.12, type: 'sine' },
      { ratio: 4.01, gain: 0.05, type: 'sine' },
      { ratio: 1.0007, gain: 0.22, type: 'sine', detune: -3 },
    ],
    attack: 0.006,
    decay: 0.85,
    sustain: 0.3,
    release: 0.55,
    cutoff: 5600,
    reverb: 0.24,
  },
  musicbox: {
    partials: [
      { ratio: 1, gain: 1, type: 'sine' },
      { ratio: 2.01, gain: 0.32, type: 'sine' },
      { ratio: 3.02, gain: 0.14, type: 'sine' },
      { ratio: 4.97, gain: 0.07, type: 'sine' },
      { ratio: 2.005, gain: 0.1, type: 'triangle', detune: 4 },
    ],
    attack: 0.003,
    decay: 1.05,
    sustain: 0.05,
    release: 0.7,
    cutoff: 8600,
    reverb: 0.32,
  },
  bells: {
    partials: [
      { ratio: 1, gain: 1, type: 'sine' },
      { ratio: 2.76, gain: 0.4, type: 'sine' },
      { ratio: 5.4, gain: 0.16, type: 'sine' },
      { ratio: 8.93, gain: 0.06, type: 'sine' },
      { ratio: 2.005, gain: 0.12, type: 'triangle' },
    ],
    attack: 0.002,
    decay: 1.4,
    sustain: 0.04,
    release: 0.9,
    cutoff: 9000,
    reverb: 0.36,
  },
  strings: {
    partials: [
      { ratio: 1, gain: 0.8, type: 'sawtooth' },
      { ratio: 1.004, gain: 0.55, type: 'sawtooth', detune: 5 },
      { ratio: 0.998, gain: 0.35, type: 'sawtooth', detune: -5 },
      { ratio: 2, gain: 0.16, type: 'sine' },
    ],
    attack: 0.2,
    decay: 0.55,
    sustain: 0.6,
    release: 0.75,
    cutoff: 2500,
    reverb: 0.35,
    vibrato: { rate: 5.1, depth: 4.5 },
  },
  harp: {
    partials: [
      { ratio: 1, gain: 1, type: 'triangle' },
      { ratio: 2.004, gain: 0.38, type: 'sine' },
      { ratio: 3.01, gain: 0.14, type: 'sine' },
      { ratio: 4.03, gain: 0.06, type: 'sine' },
      { ratio: 1.001, gain: 0.18, type: 'sine', detune: 3 },
    ],
    attack: 0.005,
    decay: 1.25,
    sustain: 0.14,
    release: 0.85,
    cutoff: 6800,
    reverb: 0.36,
  },
  organ: {
    partials: [
      { ratio: 1, gain: 0.62, type: 'sine' },
      { ratio: 2, gain: 0.34, type: 'sine' },
      { ratio: 3, gain: 0.18, type: 'sine' },
      { ratio: 4, gain: 0.1, type: 'sine' },
      { ratio: 0.5, gain: 0.26, type: 'sine' },
      { ratio: 6, gain: 0.05, type: 'sine' },
    ],
    attack: 0.14,
    decay: 0.45,
    sustain: 0.72,
    release: 0.5,
    cutoff: 4200,
    reverb: 0.3,
  },
  celebration: {
    partials: [
      { ratio: 1, gain: 1, type: 'triangle' },
      { ratio: 2.004, gain: 0.48, type: 'sine' },
      { ratio: 3.01, gain: 0.2, type: 'sine' },
      { ratio: 4.99, gain: 0.09, type: 'sine' },
      { ratio: 1.0009, gain: 0.2, type: 'triangle', detune: 4 },
    ],
    attack: 0.004,
    decay: 0.5,
    sustain: 0.2,
    release: 0.38,
    cutoff: 7600,
    reverb: 0.26,
  },
};

const BASS: Patch = {
  partials: [
    { ratio: 1, gain: 0.9, type: 'sine' },
    { ratio: 2, gain: 0.18, type: 'sine' },
    { ratio: 0.5, gain: 0.24, type: 'triangle' },
  ],
  attack: 0.012,
  decay: 0.5,
  sustain: 0.45,
  release: 0.35,
  cutoff: 1100,
  reverb: 0.1,
};

/** Deterministic noise, so a track sounds the same on every play and export. */
function noise(seed: number): number {
  const value = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function totalBeats(track: Track): number {
  const melody = track.melody.reduce((sum, note) => sum + note.beats, 0);
  const bass = track.bass.reduce((sum, note) => sum + note.beats, 0);
  return Math.max(melody, bass);
}

export function loopSeconds(track: Track): number {
  return (totalBeats(track) * 60) / track.bpm;
}

function impulse(ctx: BaseAudioContext, seconds = 2.4, decay = 3): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(rate * seconds));
  const buffer = ctx.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel);
    let seed = channel === 0 ? 113 : 977;
    for (let index = 0; index < length; index += 1) {
      seed = (seed * 16807) % 2147483647;
      const random = (seed - 1) / 2147483646;
      data[index] = (random * 2 - 1) * Math.pow(1 - index / length, decay);
    }
  }
  return buffer;
}

export interface MusicMix {
  /** Notes connect here. */
  input: GainNode;
  /** Notes send a share of themselves here for the room. */
  send: GainNode;
}

/**
 * Master chain: dry plus a convolution room into a gentle compressor and a
 * soft top-end roll-off. It gives the thin oscillator notes the body and space
 * of a produced recording without any external audio file.
 */
export function createMix(ctx: BaseAudioContext, destination: AudioNode): MusicMix {
  const input = ctx.createGain();
  input.gain.value = 0.62;

  const send = ctx.createGain();
  send.gain.value = 0.55;
  const reverb = ctx.createConvolver();
  reverb.buffer = impulse(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 0.5;

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -18;
  compressor.knee.value = 20;
  compressor.ratio.value = 3;
  compressor.attack.value = 0.006;
  compressor.release.value = 0.28;

  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 9800;
  tone.Q.value = 0.4;

  input.connect(compressor);
  send.connect(reverb);
  reverb.connect(wet);
  wet.connect(compressor);
  compressor.connect(tone);
  tone.connect(destination);

  return { input, send };
}

interface VoiceOptions {
  peak: number;
  patch: Patch;
  pan: number;
  reverb: number;
}

function playVoice(
  ctx: BaseAudioContext,
  mix: MusicMix,
  frequency: number,
  start: number,
  duration: number,
  options: VoiceOptions,
  seed: number,
): void {
  if (duration <= 0.01) return;
  const { patch } = options;
  const envelope = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = patch.cutoff;
  filter.Q.value = 0.4;

  const panner =
    typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
  if (panner) panner.pan.value = Math.max(-0.8, Math.min(0.8, options.pan));

  filter.connect(envelope);
  if (panner) {
    envelope.connect(panner);
    panner.connect(mix.input);
    const sendGain = ctx.createGain();
    sendGain.gain.value = options.reverb;
    panner.connect(sendGain);
    sendGain.connect(mix.send);
  } else {
    envelope.connect(mix.input);
    const sendGain = ctx.createGain();
    sendGain.gain.value = options.reverb;
    envelope.connect(sendGain);
    sendGain.connect(mix.send);
  }

  const end = start + duration;
  const attack = Math.max(0.004, Math.min(patch.attack, duration * 0.3));
  const release = Math.max(0.04, Math.min(patch.release, duration * 0.4));
  const sustainLevel = Math.max(0.0002, options.peak * patch.sustain);
  const sustainAt = Math.max(start + attack + 0.02, Math.min(end - 0.04, start + attack + patch.decay));
  const releaseAt = Math.max(sustainAt + 0.01, end - release);
  const peak = Math.max(0.0002, options.peak);

  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(peak, start + attack);
  envelope.gain.exponentialRampToValueAtTime(sustainLevel, sustainAt);
  envelope.gain.setValueAtTime(sustainLevel, Math.min(releaseAt, end - 0.005));
  envelope.gain.exponentialRampToValueAtTime(0.0001, end);

  let vibrato: { depth: GainNode } | null = null;
  if (patch.vibrato) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = patch.vibrato.rate;
    depth.gain.value = patch.vibrato.depth;
    lfo.connect(depth);
    lfo.start(start);
    lfo.stop(end + 0.12);
    vibrato = { depth };
  }

  for (const partial of patch.partials) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = partial.type;
    osc.frequency.value = frequency * partial.ratio;
    osc.detune.value = (partial.detune ?? 0) + (noise(seed + partial.ratio) - 0.5) * 5;
    gain.gain.value = partial.gain;
    osc.connect(gain);
    gain.connect(filter);
    /* Vibrato is a few cents of detune on every partial, so the whole note
       breathes together instead of sounding like a warble effect. */
    vibrato?.depth.connect(osc.detune);
    osc.start(start);
    osc.stop(end + 0.12);
  }
}

/**
 * Schedules one pass of the track at `offset` seconds on the context clock.
 * Melody notes carry the tune; the bass is played with a warm, short voice.
 */
export function scheduleTrack(
  ctx: BaseAudioContext,
  track: Track,
  mix: MusicMix,
  offset: number,
): void {
  const beat = 60 / track.bpm;
  const patch = PATCHES[track.instrument ?? 'piano'];
  let index = 0;
  let time = offset;

  for (const note of track.melody) {
    const duration = note.beats * beat;
    if (note.midi !== null) {
      const velocity = 0.82 + noise(index * 3.7) * 0.18;
      playVoice(
        ctx,
        mix,
        midiToHz(note.midi),
        time + (noise(index * 9.1) - 0.5) * 0.012,
        duration * 0.96,
        {
          peak: track.gain * velocity,
          patch,
          pan: (noise(index * 5.3) - 0.5) * 0.5,
          reverb: patch.reverb,
        },
        index,
      );
    }
    time += duration;
    index += 1;
  }

  time = offset;
  index = 0;
  for (const note of track.bass) {
    const duration = note.beats * beat;
    if (note.midi !== null) {
      playVoice(
        ctx,
        mix,
        midiToHz(note.midi),
        time + 0.01,
        duration * 1.08,
        {
          peak: track.gain * 0.52,
          patch: BASS,
          pan: 0,
          reverb: BASS.reverb,
        },
        1000 + index,
      );
    }
    time += duration;
    index += 1;
  }
}
