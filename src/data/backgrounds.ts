import type { MomentName } from './moments';
import type { SceneGroup } from './scenes';
import type { TKey } from '../i18n/translations';

/**
 * THE SURROUNDING BACKGROUND TEMPLATE GALLERY.
 *
 * Every picture was painted for MAGIC MOMENTS and ships with the app in
 * `public/backgrounds`, so nothing is hot-linked from a stock site and nothing
 * can disappear from under a saved card. A background is only ever the scene
 * behind and around the card: it is never offered as card artwork and it is
 * stored on the card under `selectedBackgroundTemplateId`, apart from the card
 * template. This file only supplies the painted photo assets; the single
 * `backgroundTemplates` collection is built in `data/backgroundTemplates.ts`.
 */

export type BackgroundCategoryId =
  | 'romantic'
  | 'nature'
  | 'celebration'
  | 'fantasy'
  | 'elegant'
  | 'holidays'
  | 'wedding'
  | 'kids'
  | 'landscapes'
  | 'abstract';

export interface BackgroundCategory {
  id: BackgroundCategoryId;
  labelKey: TKey;
  moment: MomentName;
}

export const BACKGROUND_CATEGORIES: BackgroundCategory[] = [
  { id: 'romantic', labelKey: 'bg.cat.romantic', moment: 'rose' },
  { id: 'nature', labelKey: 'bg.cat.nature', moment: 'sprig' },
  { id: 'celebration', labelKey: 'bg.cat.celebration', moment: 'confetti' },
  { id: 'fantasy', labelKey: 'bg.cat.fantasy', moment: 'moon' },
  { id: 'elegant', labelKey: 'bg.cat.elegant', moment: 'sparkle' },
  { id: 'holidays', labelKey: 'bg.cat.holidays', moment: 'snowflake' },
  { id: 'wedding', labelKey: 'bg.cat.wedding', moment: 'ring' },
  { id: 'kids', labelKey: 'bg.cat.kids', moment: 'balloon' },
  { id: 'landscapes', labelKey: 'bg.cat.landscapes', moment: 'mountain' },
  { id: 'abstract', labelKey: 'bg.cat.abstract', moment: 'palette' },
];

export interface BackgroundAsset {
  id: string;
  category: BackgroundCategoryId;
  /** The family the background belongs to in the background gallery. */
  group: SceneGroup;
  /** Proper name, shown under the swatch. */
  name: string;
  src: string;
}

/** Browsing families for backgrounds, expressed in the scene vocabulary. */
const GROUP_OF: Record<BackgroundCategoryId, SceneGroup> = {
  romantic: 'romance',
  nature: 'nature',
  celebration: 'celebration',
  fantasy: 'fantasy',
  elegant: 'luxury',
  holidays: 'holiday',
  wedding: 'romance',
  kids: 'pastel',
  landscapes: 'nature',
  abstract: 'magic',
};

function asset(id: string, category: BackgroundCategoryId, name: string): BackgroundAsset {
  return { id, category, group: GROUP_OF[category], name, src: `/backgrounds/${id}.jpg` };
}

export const BACKGROUNDS: BackgroundAsset[] = [
  asset('romantic-rose-veil', 'romantic', 'Rose Veil'),
  asset('romantic-candlelight', 'romantic', 'Candlelight'),
  asset('nature-wildflower-meadow', 'nature', 'Wildflower Meadow'),
  asset('nature-fern-shadow', 'nature', 'Fern Shadow'),
  asset('birthday-confetti-cream', 'celebration', 'Confetti Cream'),
  asset('birthday-gold-balloons', 'celebration', 'Gold Balloons'),
  asset('fantasy-moonlit-forest', 'fantasy', 'Moonlit Forest'),
  asset('fantasy-cloud-castle', 'fantasy', 'Cloud Castle'),
  asset('elegant-marble-gold', 'elegant', 'Marble & Gold'),
  asset('elegant-linen-shadow', 'elegant', 'Linen Shadow'),
  asset('christmas-pine-lights', 'holidays', 'Pine Lights'),
  asset('christmas-snow-window', 'holidays', 'Snow Window'),
  asset('wedding-lace-ivory', 'wedding', 'Lace & Ivory'),
  asset('wedding-garden-arch', 'wedding', 'Garden Arch'),
  asset('kids-pastel-stars', 'kids', 'Pastel Stars'),
  asset('kids-rainbow-clouds', 'kids', 'Rainbow Clouds'),
  asset('landscape-misty-lake', 'landscapes', 'Misty Lake'),
  asset('landscape-sunset-hills', 'landscapes', 'Sunset Hills'),
  asset('abstract-watercolor-wash', 'abstract', 'Watercolour Wash'),
  asset('abstract-ink-marble', 'abstract', 'Ink Marble'),
];

export const BACKGROUND_BY_ID: Map<string, BackgroundAsset> = new Map(
  BACKGROUNDS.map((item) => [item.id, item]),
);


