/**
 * The scenes that sit *behind* the folded card. They are painted with layered
 * CSS gradients rather than photographs: nothing to download, nothing that can
 * expire, and the card artwork on top is never touched. A scene is a separate
 * choice from the card design and is stored separately on every card.
 */

export type SceneOverlay =
  | 'petals'
  | 'bokeh'
  | 'forest'
  | 'sparkle'
  | 'snow'
  | 'confetti'
  | 'rays'
  | 'mist'
  | 'stars'
  | 'lace';

export type SceneGroup =
  | 'romance'
  | 'fantasy'
  | 'celebration'
  | 'luxury'
  | 'nature'
  | 'holiday'
  | 'pastel'
  | 'magic';

export const SCENE_GROUPS: SceneGroup[] = [
  'romance',
  'fantasy',
  'celebration',
  'luxury',
  'nature',
  'holiday',
  'pastel',
  'magic',
];

export interface Scene {
  id: string;
  /** Proper name, like a place. Shown under the swatch. */
  name: string;
  /** The base wash behind the card. */
  bg: string;
  overlay: SceneOverlay;
  /** A short hint of what the scene feels like. */
  mood: string;
  /** The family this scene belongs to, used by the background gallery. */
  group: SceneGroup;
}

export const SCENES: Scene[] = [
  {
    id: 'rose-garden',
    name: 'Rose Garden',
    mood: 'Romantic rose gardens',
    bg: 'radial-gradient(120% 90% at 50% 8%, #f7d7dd 0%, #e9a8b8 38%, #b75f7c 74%, #5d2438 100%)',
    overlay: 'petals',
    group: 'romance',
  },
  {
    id: 'candlelight',
    name: 'Candlelight',
    mood: 'Romantic candlelit evening',
    bg: 'radial-gradient(110% 80% at 50% 18%, #ffe6b8 0%, #e8ac6b 32%, #8c4f33 70%, #2a1512 100%)',
    overlay: 'bokeh',
    group: 'romance',
  },
  {
    id: 'fairy-forest',
    name: 'Fairy Forest',
    mood: 'Magical fairy-tale woods',
    bg: 'radial-gradient(120% 90% at 50% 10%, #bfe7d4 0%, #4f9a82 30%, #1d4f45 66%, #071f1c 100%)',
    overlay: 'forest',
    group: 'fantasy',
  },
  {
    id: 'cloud-castle',
    name: 'Cloud Castle',
    mood: 'Magical sky and towers',
    bg: 'radial-gradient(120% 100% at 50% 0%, #efe1ff 0%, #c3a8ef 34%, #7a63b8 68%, #2a2150 100%)',
    overlay: 'mist',
    group: 'fantasy',
  },
  {
    id: 'birthday-bash',
    name: 'Birthday Bash',
    mood: 'Birthday celebrations',
    bg: 'radial-gradient(120% 90% at 50% 12%, #fff3d6 0%, #ffcf95 34%, #f09060 70%, #7d3520 100%)',
    overlay: 'confetti',
    group: 'celebration',
  },
  {
    id: 'confetti-sky',
    name: 'Confetti Sky',
    mood: 'Party in the clouds',
    bg: 'linear-gradient(165deg, #ffe8f2 0%, #ffc9dd 34%, #cfd6ff 70%, #7d86c8 100%)',
    overlay: 'confetti',
    group: 'celebration',
  },
  {
    id: 'pastel-dream',
    name: 'Pastel Dream',
    mood: 'Elegant pastel setting',
    bg: 'linear-gradient(160deg, #fdf6ef 0%, #f6dfe6 30%, #dfe5f7 64%, #b9c3e4 100%)',
    overlay: 'bokeh',
    group: 'pastel',
  },
  {
    id: 'wildflower-meadow',
    name: 'Wildflower Meadow',
    mood: 'Beautiful nature',
    bg: 'linear-gradient(170deg, #dff0d8 0%, #b8d9a2 28%, #7fae6d 60%, #3d6440 100%)',
    overlay: 'petals',
    group: 'nature',
  },
  {
    id: 'misty-lake',
    name: 'Misty Lake',
    mood: 'Quiet water at dawn',
    bg: 'linear-gradient(178deg, #dfeef2 0%, #a9c8d0 34%, #6e97a6 64%, #33505c 100%)',
    overlay: 'mist',
    group: 'nature',
  },
  {
    id: 'pine-lights',
    name: 'Pine Lights',
    mood: 'Christmas evening',
    bg: 'radial-gradient(120% 90% at 50% 12%, #d9ecdf 0%, #6da98c 30%, #27583f 66%, #0b2418 100%)',
    overlay: 'sparkle',
    group: 'holiday',
  },
  {
    id: 'snow-window',
    name: 'Snow Window',
    mood: 'Christmas morning',
    bg: 'linear-gradient(170deg, #f4fbff 0%, #dbeefb 32%, #a9cbe4 64%, #557c9a 100%)',
    overlay: 'snow',
    group: 'holiday',
  },
  {
    id: 'gilded-salon',
    name: 'Gilded Salon',
    mood: 'Elegant and luxurious',
    bg: 'radial-gradient(120% 90% at 50% 12%, #f5e3bd 0%, #c8a066 24%, #5a3b45 60%, #24131f 100%)',
    overlay: 'lace',
    group: 'luxury',
  },
  {
    id: 'blush-bokeh',
    name: 'Blush Bokeh',
    mood: 'Soft dreamy decoration',
    bg: 'radial-gradient(120% 100% at 50% 0%, #fff0f4 0%, #f6cad8 32%, #d79bb5 66%, #7c4a67 100%)',
    overlay: 'bokeh',
    group: 'pastel',
  },
  {
    id: 'starlit-night',
    name: 'Starlit Night',
    mood: 'The house night sky',
    bg: 'radial-gradient(120% 100% at 50% 0%, #2a1f5c 0%, #1b1440 34%, #0c0a24 70%, #05040f 100%)',
    overlay: 'stars',
    group: 'magic',
  },
];

export const SCENE_BY_ID = new Map(SCENES.map((scene) => [scene.id, scene]));

export function sceneOf(id?: string | null): Scene | null {
  return id ? SCENE_BY_ID.get(id) ?? null : null;
}
