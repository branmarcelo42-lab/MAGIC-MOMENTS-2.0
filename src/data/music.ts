import type { TKey } from '../i18n/translations';
import type { SoundtrackId } from '../types';
import type { Instrument } from '../lib/synth';

export interface Note {
  /** MIDI note number, or null for a rest. */
  midi: number | null;
  beats: number;
}

export type TrackCategory =
  | 'romantic'
  | 'birthday'
  | 'fantasy'
  | 'heartfelt'
  | 'peaceful'
  | 'nature'
  | 'christmas'
  | 'wedding'
  | 'uplifting'
  | 'children'
  | 'piano'
  | 'cinematic'
  | 'religious';

export interface Track {
  id: SoundtrackId;
  /** The house tracks predate the library and are named through i18n. */
  nameKey?: TKey;
  /** Library tracks carry their own title, like a piece of sheet music. */
  name?: string;
  category: TrackCategory;
  bpm: number;
  wave: OscillatorType;
  /** The instrument patch this track is played with (see `lib/synth`). */
  instrument: Instrument;
  gain: number;
  melody: Note[];
  bass: Note[];
}

/**
 * Every soundtrack is an original composition generated with the Web Audio API,
 * so there is no third-party recording to license or claim.
 */
const HOUSE_TRACKS: Track[] = [
  {
    id: 'sparkle-lullaby',
    category: 'children',
    nameKey: 'music.sparkle-lullaby',
    bpm: 84,
    wave: 'triangle',
    instrument: 'musicbox',
    gain: 0.16,
    // 3/4 music-box lullaby in C major
    melody: [
      { midi: 76, beats: 1 }, { midi: 79, beats: 1 }, { midi: 84, beats: 1 },
      { midi: 83, beats: 1.5 }, { midi: 79, beats: 0.5 }, { midi: 76, beats: 1 },
      { midi: 74, beats: 1 }, { midi: 76, beats: 1 }, { midi: 81, beats: 1 },
      { midi: 79, beats: 2 }, { midi: null, beats: 1 },
      { midi: 72, beats: 1 }, { midi: 76, beats: 1 }, { midi: 79, beats: 1 },
      { midi: 81, beats: 1.5 }, { midi: 79, beats: 0.5 }, { midi: 76, beats: 1 },
      { midi: 74, beats: 1 }, { midi: 72, beats: 2 }, { midi: null, beats: 1 },
    ],
    bass: [
      { midi: 48, beats: 3 }, { midi: 41, beats: 3 }, { midi: 43, beats: 3 },
      { midi: 48, beats: 3 }, { midi: 48, beats: 3 }, { midi: 41, beats: 3 },
      { midi: 43, beats: 3 }, { midi: 48, beats: 3 },
    ],
  },
  {
    id: 'warm-waltz',
    category: 'romantic',
    nameKey: 'music.warm-waltz',
    bpm: 108,
    wave: 'sine',
    instrument: 'piano',
    gain: 0.18,
    // gentle waltz in F major
    melody: [
      { midi: 77, beats: 1 }, { midi: 81, beats: 1 }, { midi: 84, beats: 1 },
      { midi: 82, beats: 1 }, { midi: 81, beats: 1 }, { midi: 77, beats: 1 },
      { midi: 79, beats: 1 }, { midi: 77, beats: 1 }, { midi: 74, beats: 1 },
      { midi: 77, beats: 3 },
      { midi: 72, beats: 1 }, { midi: 77, beats: 1 }, { midi: 81, beats: 1 },
      { midi: 84, beats: 1 }, { midi: 82, beats: 1 }, { midi: 81, beats: 1 },
      { midi: 79, beats: 1 }, { midi: 81, beats: 2 }, { midi: null, beats: 1 },
    ],
    bass: [
      { midi: 41, beats: 1 }, { midi: 53, beats: 1 }, { midi: 57, beats: 1 },
      { midi: 46, beats: 1 }, { midi: 53, beats: 1 }, { midi: 58, beats: 1 },
      { midi: 43, beats: 1 }, { midi: 55, beats: 1 }, { midi: 59, beats: 1 },
      { midi: 41, beats: 1 }, { midi: 53, beats: 1 }, { midi: 57, beats: 1 },
      { midi: 36, beats: 1 }, { midi: 48, beats: 1 }, { midi: 55, beats: 1 },
      { midi: 41, beats: 1 }, { midi: 53, beats: 1 }, { midi: 57, beats: 1 },
      { midi: 46, beats: 1 }, { midi: 53, beats: 1 }, { midi: 58, beats: 1 },
      { midi: 43, beats: 1 }, { midi: 55, beats: 1 }, { midi: 59, beats: 1 },
      { midi: 41, beats: 3 },
    ],
  },
  {
    id: 'starlight-chimes',
    category: 'fantasy',
    nameKey: 'music.starlight-chimes',
    bpm: 66,
    wave: 'sine',
    instrument: 'bells',
    gain: 0.2,
    // slow, wide arpeggios in A minor add9
    melody: [
      { midi: 81, beats: 2 }, { midi: 84, beats: 2 }, { midi: 88, beats: 2 }, { midi: 91, beats: 2 },
      { midi: 88, beats: 2 }, { midi: 84, beats: 2 }, { midi: 81, beats: 4 },
      { midi: 79, beats: 2 }, { midi: 83, beats: 2 }, { midi: 86, beats: 2 }, { midi: 91, beats: 2 },
      { midi: 88, beats: 2 }, { midi: 83, beats: 2 }, { midi: 79, beats: 4 },
    ],
    bass: [
      { midi: 45, beats: 8 }, { midi: 40, beats: 8 }, { midi: 43, beats: 8 }, { midi: 38, beats: 8 },
    ],
  },
  {
    id: 'gentle-morning',
    category: 'peaceful',
    nameKey: 'music.gentle-morning',
    bpm: 92,
    wave: 'triangle',
    instrument: 'harp',
    gain: 0.15,
    // warm G major arpeggio
    melody: [
      { midi: 74, beats: 1 }, { midi: 79, beats: 1 }, { midi: 83, beats: 1 }, { midi: 86, beats: 1 },
      { midi: 83, beats: 1 }, { midi: 79, beats: 1 }, { midi: 81, beats: 2 },
      { midi: 74, beats: 1 }, { midi: 78, beats: 1 }, { midi: 81, beats: 1 }, { midi: 86, beats: 1 },
      { midi: 83, beats: 1 }, { midi: 78, beats: 1 }, { midi: 74, beats: 2 },
      { midi: 76, beats: 1 }, { midi: 79, beats: 1 }, { midi: 83, beats: 1 }, { midi: 88, beats: 1 },
      { midi: 86, beats: 2 }, { midi: 83, beats: 2 },
      { midi: 81, beats: 1 }, { midi: 79, beats: 1 }, { midi: 74, beats: 2 }, { midi: null, beats: 1 },
    ],
    bass: [
      { midi: 43, beats: 4 }, { midi: 38, beats: 4 }, { midi: 45, beats: 4 }, { midi: 40, beats: 4 },
      { midi: 43, beats: 4 }, { midi: 38, beats: 4 }, { midi: 45, beats: 4 }, { midi: 43, beats: 4 },
    ],
  },
];

/* ------------------------------------------------------------------ library */

export interface TrackCategoryMeta {
  id: TrackCategory;
  labelKey: TKey;
}

export const TRACK_CATEGORIES: TrackCategoryMeta[] = [
  { id: 'romantic', labelKey: 'music.cat.romantic' },
  { id: 'wedding', labelKey: 'music.cat.wedding' },
  { id: 'birthday', labelKey: 'music.cat.birthday' },
  { id: 'fantasy', labelKey: 'music.cat.fantasy' },
  { id: 'heartfelt', labelKey: 'music.cat.heartfelt' },
  { id: 'peaceful', labelKey: 'music.cat.peaceful' },
  { id: 'nature', labelKey: 'music.cat.nature' },
  { id: 'christmas', labelKey: 'music.cat.christmas' },
  { id: 'uplifting', labelKey: 'music.cat.uplifting' },
  { id: 'children', labelKey: 'music.cat.children' },
  { id: 'piano', labelKey: 'music.cat.piano' },
  { id: 'cinematic', labelKey: 'music.cat.cinematic' },
  { id: 'religious', labelKey: 'music.cat.religious' },
];

const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  penta: [0, 2, 4, 7, 9],
} as const;

type Mode = keyof typeof SCALES;
type Texture = 'arpeggio' | 'box' | 'waltz' | 'pad' | 'bells';

interface Recipe {
  mode: Mode;
  tonic: number;
  progression: number[];
  texture: Texture;
  bpm: number;
  wave: OscillatorType;
  instrument: Instrument;
  gain: number;
  octave: number;
  density: number;
  bars: number;
}

/**
 * Each category has its own temperament — a mode, a chord walk, a texture and a
 * playing speed — so the shelf reads as ten families rather than sixty variations
 * of one tune. Everything below is generated from that grammar with a seed taken
 * from the track id: the same id always yields the same notes, which is what lets
 * the video exporter carry the identical soundtrack.
 */
const CATEGORY_RECIPE: Record<TrackCategory, Omit<Recipe, 'tonic' | 'bpm'>> = {
  romantic: { mode: 'major', progression: [1, 6, 4, 5], texture: 'box', wave: 'sine', instrument: 'piano', gain: 0.17, octave: 1, density: 0.62, bars: 8 },
  wedding: { mode: 'major', progression: [1, 5, 6, 4], texture: 'waltz', wave: 'sine', instrument: 'piano', gain: 0.17, octave: 1, density: 0.66, bars: 8 },
  birthday: { mode: 'major', progression: [1, 4, 5, 1], texture: 'arpeggio', wave: 'triangle', instrument: 'celebration', gain: 0.15, octave: 1, density: 0.58, bars: 8 },
  fantasy: { mode: 'lydian', progression: [1, 3, 6, 4], texture: 'bells', wave: 'sine', instrument: 'musicbox', gain: 0.15, octave: 2, density: 0.6, bars: 6 },
  heartfelt: { mode: 'minor', progression: [1, 4, 6, 5], texture: 'box', wave: 'sine', instrument: 'piano', gain: 0.17, octave: 0, density: 0.52, bars: 8 },
  peaceful: { mode: 'major', progression: [1, 5, 6, 4], texture: 'pad', wave: 'sine', instrument: 'harp', gain: 0.14, octave: 0, density: 0.45, bars: 6 },
  nature: { mode: 'penta', progression: [1, 5, 1, 4], texture: 'arpeggio', wave: 'triangle', instrument: 'harp', gain: 0.13, octave: 1, density: 0.5, bars: 8 },
  christmas: { mode: 'major', progression: [1, 4, 5, 6], texture: 'bells', wave: 'triangle', instrument: 'bells', gain: 0.15, octave: 2, density: 0.55, bars: 8 },
  uplifting: { mode: 'major', progression: [1, 4, 5, 6], texture: 'arpeggio', wave: 'triangle', instrument: 'strings', gain: 0.16, octave: 1, density: 0.62, bars: 8 },
  children: { mode: 'major', progression: [1, 4, 1, 5], texture: 'box', wave: 'triangle', instrument: 'musicbox', gain: 0.15, octave: 1, density: 0.64, bars: 6 },
  piano: { mode: 'major', progression: [1, 5, 6, 3], texture: 'box', wave: 'triangle', instrument: 'piano', gain: 0.16, octave: 1, density: 0.5, bars: 8 },
  cinematic: { mode: 'dorian', progression: [1, 6, 3, 7], texture: 'pad', wave: 'sine', instrument: 'strings', gain: 0.17, octave: 0, density: 0.48, bars: 8 },
  religious: { mode: 'major', progression: [1, 4, 5, 1], texture: 'pad', wave: 'sine', instrument: 'organ', gain: 0.16, octave: 0, density: 0.55, bars: 8 },
};

function seedOf(id: string): number {
  let hash = 2166136261;
  for (let index = 0; index < id.length; index += 1) {
    hash ^= id.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function random(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function degreeToMidi(mode: Mode, tonic: number, degree: number, octave = 0): number {
  const scale = SCALES[mode];
  const index = degree - 1;
  const step = scale[((index % scale.length) + scale.length) % scale.length];
  const wrap = Math.floor(index / scale.length);
  return tonic + octave * 12 + wrap * 12 + step;
}

function compose(id: string, recipe: Recipe): { melody: Note[]; bass: Note[] } {
  const rand = random(seedOf(id));
  const waltz = recipe.texture === 'waltz';
  const beatsPerBar = waltz ? 3 : 4;
  const melody: Note[] = [];
  const bass: Note[] = [];

  for (let bar = 0; bar < recipe.bars; bar += 1) {
    const degree = recipe.progression[bar % recipe.progression.length];
    const chord = [0, 2, 4].map((third) => degreeToMidi(recipe.mode, recipe.tonic, degree + third));
    const root = degreeToMidi(recipe.mode, recipe.tonic, degree, -2);

    if (waltz) {
      bass.push({ midi: root, beats: 1 }, { midi: chord[1] - 12, beats: 1 }, { midi: chord[2] - 12, beats: 1 });
    } else {
      bass.push({ midi: root, beats: beatsPerBar / 2 }, { midi: chord[2] - 12, beats: beatsPerBar / 2 });
    }

    if (recipe.texture === 'pad') {
      melody.push({ midi: chord[2] + 12, beats: beatsPerBar / 2 }, { midi: chord[1] + 12, beats: beatsPerBar / 2 });
      continue;
    }
    if (recipe.texture === 'bells') {
      melody.push(
        { midi: chord[0] + recipe.octave * 12, beats: 1 },
        { midi: chord[2] + recipe.octave * 12, beats: 1 },
        { midi: chord[1] + recipe.octave * 12, beats: 1 },
        { midi: chord[0] + 12 + recipe.octave * 12, beats: 1 },
      );
      continue;
    }
    if (waltz) {
      for (let beat = 0; beat < 3; beat += 1) {
        if (rand() > recipe.density + 0.3) {
          melody.push({ midi: null, beats: 1 });
          continue;
        }
        const tone = [chord[0], chord[1], chord[2]][(beat + bar) % 3];
        melody.push({ midi: tone + recipe.octave * 12 + (rand() > 0.84 ? 12 : 0), beats: 1 });
      }
      continue;
    }

    const steps = beatsPerBar * 2;
    let previous = chord[0] + recipe.octave * 12;
    for (let step = 0; step < steps; step += 1) {
      if (rand() > recipe.density) {
        melody.push({ midi: null, beats: 0.5 });
        continue;
      }
      /* indexes into the three chord tones, never past the end */
      const shape = recipe.texture === 'arpeggio' ? [0, 2, 1, 2][step % 4] : [0, 1, 2, 1][step % 4];
      let midi = chord[shape] + recipe.octave * 12;
      if (rand() > 0.86) midi += 12;
      while (Math.abs(midi - previous) > 9) midi += midi > previous ? -12 : 12;
      melody.push({ midi, beats: 0.5 });
      previous = midi;
    }
  }

  /* A cadence, so the loop closes instead of stopping mid-phrase. */
  melody.push({ midi: degreeToMidi(recipe.mode, recipe.tonic, 1, recipe.octave), beats: beatsPerBar });
  return { melody, bass };
}

interface LibrarySeed {
  id: string;
  name: string;
  category: TrackCategory;
  tonic: number;
  bpm: number;
  mode?: Mode;
  octave?: number;
}

const LIBRARY_SEEDS: LibrarySeed[] = [
  /* Romantic and Love */
  { id: 'velvet-moonlight', name: 'Velvet Moonlight', category: 'romantic', tonic: 57, bpm: 72 },
  { id: 'rose-petal-waltz', name: 'Rose Petal Waltz', category: 'romantic', tonic: 53, bpm: 84, mode: 'major' },
  { id: 'slow-dance-at-midnight', name: 'Slow Dance at Midnight', category: 'romantic', tonic: 55, bpm: 68 },
  { id: 'honeyed-light', name: 'Honeyed Light', category: 'romantic', tonic: 60, bpm: 76 },
  { id: 'two-cups-of-tea', name: 'Two Cups of Tea', category: 'romantic', tonic: 62, bpm: 80 },
  { id: 'letters-by-candlelight', name: 'Letters by Candlelight', category: 'romantic', tonic: 59, bpm: 74 },

  /* Wedding and Anniversary */
  { id: 'vows-in-the-garden', name: 'Vows in the Garden', category: 'wedding', tonic: 58, bpm: 90 },
  { id: 'white-lace-march', name: 'White Lace March', category: 'wedding', tonic: 60, bpm: 96, mode: 'major' },
  { id: 'the-first-dance', name: 'The First Dance', category: 'wedding', tonic: 55, bpm: 88 },
  { id: 'something-borrowed', name: 'Something Borrowed', category: 'wedding', tonic: 62, bpm: 92 },
  { id: 'chapel-light', name: 'Chapel Light', category: 'wedding', tonic: 57, bpm: 86 },
  { id: 'ever-after', name: 'Ever After', category: 'wedding', tonic: 63, bpm: 94 },

  /* Birthday and Celebration */
  { id: 'sugarplum-parade', name: 'Sugarplum Parade', category: 'birthday', tonic: 60, bpm: 116 },
  { id: 'confetti-morning', name: 'Confetti Morning', category: 'birthday', tonic: 62, bpm: 120 },
  { id: 'cake-and-candles', name: 'Cake and Candles', category: 'birthday', tonic: 58, bpm: 112 },
  { id: 'balloon-waltz', name: 'Balloon Waltz', category: 'birthday', tonic: 65, bpm: 108 },
  { id: 'birthday-bell-chorus', name: 'Birthday Bell Chorus', category: 'birthday', tonic: 63, bpm: 124 },
  { id: 'year-of-wonder', name: 'Year of Wonder', category: 'birthday', tonic: 55, bpm: 118 },

  /* Fairy-tale and Fantasy */
  { id: 'moonlit-carousel', name: 'Moonlit Carousel', category: 'fantasy', tonic: 64, bpm: 72 },
  { id: 'pixie-procession', name: 'Pixie Procession', category: 'fantasy', tonic: 66, bpm: 76 },
  { id: 'castle-in-the-clouds', name: 'Castle in the Clouds', category: 'fantasy', tonic: 62, bpm: 68 },
  { id: 'wand-and-whisker', name: 'Wand and Whisker', category: 'fantasy', tonic: 67, bpm: 84 },
  { id: 'starlit-spellbook', name: 'Starlit Spellbook', category: 'fantasy', tonic: 60, bpm: 70, mode: 'dorian' },
  { id: 'dragonfly-ballroom', name: 'Dragonfly Ballroom', category: 'fantasy', tonic: 69, bpm: 78 },

  /* Emotional and Heartfelt */
  { id: 'a-quiet-thank-you', name: 'A Quiet Thank You', category: 'heartfelt', tonic: 57, bpm: 66 },
  { id: 'letters-i-never-sent', name: 'Letters I Never Sent', category: 'heartfelt', tonic: 55, bpm: 64 },
  { id: 'home-in-your-voice', name: 'Home in Your Voice', category: 'heartfelt', tonic: 60, bpm: 68, mode: 'minor' },
  { id: 'paper-hearts', name: 'Paper Hearts', category: 'heartfelt', tonic: 62, bpm: 70 },
  { id: 'the-long-way-back', name: 'The Long Way Back', category: 'heartfelt', tonic: 53, bpm: 62 },
  { id: 'holding-on-gently', name: 'Holding On Gently', category: 'heartfelt', tonic: 58, bpm: 72, mode: 'dorian' },

  /* Peaceful and Relaxing */
  { id: 'still-water', name: 'Still Water', category: 'peaceful', tonic: 55, bpm: 58 },
  { id: 'linen-and-light', name: 'Linen and Light', category: 'peaceful', tonic: 57, bpm: 60 },
  { id: 'slow-sunday', name: 'Slow Sunday', category: 'peaceful', tonic: 60, bpm: 56 },
  { id: 'cloud-drift', name: 'Cloud Drift', category: 'peaceful', tonic: 53, bpm: 54 },
  { id: 'gentle-rain-window', name: 'Gentle Rain Window', category: 'peaceful', tonic: 58, bpm: 62, mode: 'dorian' },
  { id: 'unhurried', name: 'Unhurried', category: 'peaceful', tonic: 62, bpm: 52 },

  /* Nature and Outdoors */
  { id: 'meadow-morning', name: 'Meadow Morning', category: 'nature', tonic: 60, bpm: 88 },
  { id: 'river-stones', name: 'River Stones', category: 'nature', tonic: 55, bpm: 84 },
  { id: 'forest-path', name: 'Forest Path', category: 'nature', tonic: 62, bpm: 90, mode: 'dorian' },
  { id: 'birds-at-dawn', name: 'Birds at Dawn', category: 'nature', tonic: 67, bpm: 96 },
  { id: 'wildflowers', name: 'Wildflowers', category: 'nature', tonic: 57, bpm: 82 },
  { id: 'coastal-breeze', name: 'Coastal Breeze', category: 'nature', tonic: 64, bpm: 80 },

  /* Christmas and Holidays */
  { id: 'first-snowfall', name: 'First Snowfall', category: 'christmas', tonic: 60, bpm: 94 },
  { id: 'candlelit-stable', name: 'Candlelit Stable', category: 'christmas', tonic: 57, bpm: 88 },
  { id: 'sleigh-bells-softly', name: 'Sleigh Bells Softly', category: 'christmas', tonic: 62, bpm: 108 },
  { id: 'evergreen-waltz', name: 'Evergreen Waltz', category: 'christmas', tonic: 55, bpm: 98, mode: 'major' },
  { id: 'mulled-wine-warmth', name: 'Mulled Wine Warmth', category: 'christmas', tonic: 58, bpm: 92 },
  { id: 'midwinter-lullaby', name: 'Midwinter Lullaby', category: 'christmas', tonic: 65, bpm: 84, mode: 'dorian' },

  /* Inspirational and Uplifting */
  { id: 'new-horizon', name: 'New Horizon', category: 'uplifting', tonic: 60, bpm: 122 },
  { id: 'small-triumphs', name: 'Small Triumphs', category: 'uplifting', tonic: 62, bpm: 118 },
  { id: 'rise-and-shine', name: 'Rise and Shine', category: 'uplifting', tonic: 65, bpm: 128 },
  { id: 'you-did-it', name: 'You Did It', category: 'uplifting', tonic: 58, bpm: 120 },
  { id: 'bright-morning-ahead', name: 'Bright Morning Ahead', category: 'uplifting', tonic: 63, bpm: 116 },
  { id: 'carry-the-light', name: 'Carry the Light', category: 'uplifting', tonic: 57, bpm: 124 },

  /* Children's Magic */
  { id: 'teddys-tea-party', name: "Teddy's Tea Party", category: 'children', tonic: 60, bpm: 104 },
  { id: 'little-star-parade', name: 'Little Star Parade', category: 'children', tonic: 62, bpm: 100 },
  { id: 'bubble-bath-boogie', name: 'Bubble Bath Boogie', category: 'children', tonic: 65, bpm: 112 },
  { id: 'nap-time-music-box', name: 'Nap Time Music Box', category: 'children', tonic: 57, bpm: 76 },
  { id: 'playground-chimes', name: 'Playground Chimes', category: 'children', tonic: 64, bpm: 108 },
  { id: 'sleepy-moon', name: 'Sleepy Moon', category: 'children', tonic: 55, bpm: 68 },

  /* Gentle piano compositions */
  { id: 'first-light-piano', name: 'First Light', category: 'piano', tonic: 62, bpm: 68 },
  { id: 'letters-home', name: 'Letters Home', category: 'piano', tonic: 57, bpm: 64 },
  { id: 'quiet-hands', name: 'Quiet Hands', category: 'piano', tonic: 60, bpm: 58, mode: 'dorian' },
  { id: 'sunday-rain', name: 'Sunday Rain', category: 'piano', tonic: 55, bpm: 62, mode: 'minor' },
  { id: 'a-room-of-light', name: 'A Room of Light', category: 'piano', tonic: 65, bpm: 70 },

  /* Orchestral and cinematic compositions */
  { id: 'wide-horizon', name: 'Wide Horizon', category: 'cinematic', tonic: 50, bpm: 72 },
  { id: 'the-long-road', name: 'The Long Road', category: 'cinematic', tonic: 57, bpm: 66, mode: 'dorian' },
  { id: 'crown-of-stars', name: 'Crown of Stars', category: 'cinematic', tonic: 62, bpm: 76 },
  { id: 'a-thousand-lanterns', name: 'A Thousand Lanterns', category: 'cinematic', tonic: 55, bpm: 70, mode: 'minor' },
  { id: 'tide-of-courage', name: 'Tide of Courage', category: 'cinematic', tonic: 60, bpm: 80 },

  /* Inspirational and religious compositions */
  { id: 'abide-in-light', name: 'Abide in Light', category: 'religious', tonic: 60, bpm: 68 },
  { id: 'shepherds-song', name: "Shepherd's Song", category: 'religious', tonic: 55, bpm: 64, mode: 'dorian' },
  { id: 'grace-like-rain', name: 'Grace Like Rain', category: 'religious', tonic: 65, bpm: 62 },
  { id: 'sanctuary', name: 'Sanctuary', category: 'religious', tonic: 57, bpm: 58 },
  { id: 'carry-me-home', name: 'Carry Me Home', category: 'religious', tonic: 52, bpm: 66, mode: 'minor' },
];

export const LIBRARY_TRACKS: Track[] = LIBRARY_SEEDS.map((seed) => {
  const preset = CATEGORY_RECIPE[seed.category];
  const recipe: Recipe = {
    ...preset,
    mode: seed.mode ?? preset.mode,
    octave: seed.octave ?? preset.octave,
    tonic: seed.tonic,
    bpm: seed.bpm,
  };
  return {
    id: seed.id,
    name: seed.name,
    category: seed.category,
    bpm: recipe.bpm,
    wave: recipe.wave,
    instrument: recipe.instrument,
    gain: recipe.gain,
    ...compose(seed.id, recipe),
  };
});

/** The four original soundtracks, then the sixty-piece library. */
export const TRACKS: Track[] = [...HOUSE_TRACKS, ...LIBRARY_TRACKS];

/** Loop length in seconds, so the player can show a real duration. */
export function trackSeconds(track: Track): number {
  const melody = track.melody.reduce((sum, note) => sum + note.beats, 0);
  const bass = track.bass.reduce((sum, note) => sum + note.beats, 0);
  return (Math.max(melody, bass) * 60) / track.bpm;
}

export function trackTitle(track: Track, t: (key: TKey) => string): string {
  return track.name ?? (track.nameKey ? t(track.nameKey) : track.id);
}

export function tracksIn(category: TrackCategory | 'all'): Track[] {
  return category === 'all' ? TRACKS : TRACKS.filter((track) => track.category === category);
}

export function trackCategories(): { id: TrackCategory | 'all'; labelKey: TKey; count: number }[] {
  return [
    { id: 'all', labelKey: 'music.cat.all', count: TRACKS.length },
    ...TRACK_CATEGORIES.map((category) => ({
      id: category.id,
      labelKey: category.labelKey,
      count: TRACKS.filter((track) => track.category === category.id).length,
    })),
  ];
}

export function trackOf(id: SoundtrackId): Track | null {
  return TRACKS.find((t) => t.id === id) ?? null;
}
