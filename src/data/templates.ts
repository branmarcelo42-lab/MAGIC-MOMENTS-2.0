import type { OccasionId, SoundtrackId, ThemeId } from '../types';
import { STICKER_SHELF, type MomentName } from './moments';

export interface OccasionMeta {
  id: OccasionId;
  /** The house illustration that stands for this occasion. */
  moment: MomentName;
  tint: string;
}

export const OCCASION_META: Record<OccasionId, OccasionMeta> = {
  birthday: { id: 'birthday', moment: 'cake', tint: '#F2B544' },
  anniversary: { id: 'anniversary', moment: 'hearts', tint: '#E0739A' },
  wedding: { id: 'wedding', moment: 'ring', tint: '#C9B6F5' },
  christmas: { id: 'christmas', moment: 'tree', tint: '#6FBF96' },
  valentines: { id: 'valentines', moment: 'rose', tint: '#E2557B' },
  congratulations: { id: 'congratulations', moment: 'confetti', tint: '#F5A25D' },
  thankyou: { id: 'thankyou', moment: 'hands', tint: '#9AC7A6' },
  getwell: { id: 'getwell', moment: 'sprig', tint: '#8FC9D9' },
  newbaby: { id: 'newbaby', moment: 'bear', tint: '#F3C9A2' },
  justbecause: { id: 'justbecause', moment: 'sparkle', tint: '#B7A8F0' },
};

export interface Template {
  id: string;
  occasion: OccasionId;
  theme: ThemeId;
  style: 'classic' | 'elegant' | 'playful' | 'modern';
  stickers: MomentName[];
  soundtrack: SoundtrackId;
  /** Nominal recipient shown in gallery thumbnails. */
  sample: string;
}

export const TEMPLATES: Template[] = [
  { id: 'midnight-wish', occasion: 'birthday', theme: 'midnight-bloom', style: 'elegant', stickers: ['moon', 'sparkle', 'cake'], soundtrack: 'sparkle-lullaby', sample: 'Amara' },
  { id: 'confetti-day', occasion: 'birthday', theme: 'sunlit', style: 'playful', stickers: ['balloon', 'gift', 'confetti'], soundtrack: 'gentle-morning', sample: 'Leo' },
  { id: 'starlight-wish', occasion: 'birthday', theme: 'starlit', style: 'modern', stickers: ['star', 'twinkle'], soundtrack: 'starlight-chimes', sample: 'Noor' },
  { id: 'golden-year', occasion: 'anniversary', theme: 'midnight-bloom', style: 'elegant', stickers: ['hearts', 'sparkle'], soundtrack: 'warm-waltz', sample: 'Mum & Dad' },
  { id: 'two-hearts', occasion: 'anniversary', theme: 'rose-letters', style: 'classic', stickers: ['heart', 'rose'], soundtrack: 'warm-waltz', sample: 'Sarah' },
  { id: 'always-us', occasion: 'valentines', theme: 'rose-letters', style: 'classic', stickers: ['heart', 'rose', 'butterfly'], soundtrack: 'warm-waltz', sample: 'Sam' },
  { id: 'secret-admirer', occasion: 'valentines', theme: 'starlit', style: 'modern', stickers: ['star', 'heart'], soundtrack: 'starlight-chimes', sample: 'You' },
  { id: 'winter-warmth', occasion: 'christmas', theme: 'evergreen', style: 'classic', stickers: ['tree', 'dove', 'sparkle'], soundtrack: 'gentle-morning', sample: 'Grandma' },
  { id: 'first-snow', occasion: 'christmas', theme: 'frost', style: 'modern', stickers: ['snowflake', 'sparkle'], soundtrack: 'starlight-chimes', sample: 'Elena' },
  { id: 'forever-vows', occasion: 'wedding', theme: 'frost', style: 'elegant', stickers: ['ring', 'dove', 'blossom'], soundtrack: 'warm-waltz', sample: 'Priya & Dev' },
  { id: 'garden-vows', occasion: 'wedding', theme: 'evergreen', style: 'classic', stickers: ['bouquet', 'clover', 'dove'], soundtrack: 'gentle-morning', sample: 'Ana & Tom' },
  { id: 'proud-of-you', occasion: 'congratulations', theme: 'sunlit', style: 'playful', stickers: ['confetti', 'star', 'balloon'], soundtrack: 'sparkle-lullaby', sample: 'Ravi' },
  { id: 'simple-thanks', occasion: 'thankyou', theme: 'evergreen', style: 'classic', stickers: ['hands', 'sunflower'], soundtrack: 'gentle-morning', sample: 'Julia' },
  { id: 'warm-thanks', occasion: 'thankyou', theme: 'rose-letters', style: 'elegant', stickers: ['blossom', 'coffee', 'hands'], soundtrack: 'warm-waltz', sample: 'Marta' },
  { id: 'healing-light', occasion: 'getwell', theme: 'frost', style: 'modern', stickers: ['sprig', 'dove', 'sparkle'], soundtrack: 'gentle-morning', sample: 'Ben' },
  { id: 'tiny-feet', occasion: 'newbaby', theme: 'sunlit', style: 'playful', stickers: ['bear', 'moon', 'star'], soundtrack: 'sparkle-lullaby', sample: 'Baby Iris' },
  { id: 'just-because', occasion: 'justbecause', theme: 'midnight-bloom', style: 'elegant', stickers: ['sparkle', 'moon'], soundtrack: 'sparkle-lullaby', sample: 'You' },
  { id: 'little-spark', occasion: 'justbecause', theme: 'starlit', style: 'playful', stickers: ['twinkle', 'star', 'butterfly'], soundtrack: 'starlight-chimes', sample: 'Anyone' },
];

/** The shelf offered in the create flow — the house set, in house order. */
export const STICKERS: MomentName[] = STICKER_SHELF;

export const MAX_STICKERS = 6;

export function templatesByOccasion(occasion: OccasionId | 'all'): Template[] {
  if (occasion === 'all') return TEMPLATES;
  return TEMPLATES.filter((t) => t.occasion === occasion);
}
