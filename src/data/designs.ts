import type { TKey } from '../i18n/translations';
import type { MomentName } from './moments';
import type { OccasionId, SoundtrackId, ThemeId } from '../types';

/**
 * THE GREETING-CARD TEMPLATE GALLERY.
 *
 * This file is the only source of greeting-card templates. A template is a
 * complete card — a front-cover illustration, its own matching interior
 * illustration, one palette, one sticker set and one soundtrack. A background
 * is never a card template and a card template is never a background: the
 * surrounding scene lives in `data/scenes.ts` and `data/backgrounds.ts` and is
 * stored on the card under its own `selectedBackgroundTemplateId`.
 *
 * Every illustration below is drawn from scratch for MAGIC MOMENTS as plain
 * vectors, so nothing is copied from a film, cartoon, book or another card
 * company. The characters are generic house characters: a bearded gift-giver in
 * a red suit, a manger under a star, smiling animals, a crown-and-gown princess,
 * a fairy, a unicorn, a friendly dragon, a long-necked dinosaur and so on.
 */

export type CardTemplateCategoryId =
  | 'birthday'
  | 'christmas'
  | 'religious'
  | 'romance'
  | 'animals'
  | 'fantasy'
  | 'congratulations'
  | 'wedding'
  | 'anniversary'
  | 'thankyou'
  | 'newbaby'
  | 'getwell'
  | 'friendship'
  | 'flowers'
  | 'luxury'
  | 'parents';

export interface CardTemplateCategory {
  id: CardTemplateCategoryId;
  labelKey: TKey;
  moment: MomentName;
}

export const CARD_TEMPLATE_CATEGORIES: CardTemplateCategory[] = [
  { id: 'birthday', labelKey: 'create.occasion.birthday', moment: 'cake' },
  { id: 'christmas', labelKey: 'design.christmas', moment: 'tree' },
  { id: 'religious', labelKey: 'design.religious', moment: 'dove' },
  { id: 'romance', labelKey: 'design.romance', moment: 'heart' },
  { id: 'animals', labelKey: 'design.animals', moment: 'bear' },
  { id: 'fantasy', labelKey: 'design.fantasy', moment: 'moon' },
  { id: 'congratulations', labelKey: 'create.occasion.congratulations', moment: 'confetti' },
  { id: 'wedding', labelKey: 'create.occasion.wedding', moment: 'ring' },
  { id: 'anniversary', labelKey: 'create.occasion.anniversary', moment: 'hearts' },
  { id: 'thankyou', labelKey: 'create.occasion.thankyou', moment: 'hands' },
  { id: 'newbaby', labelKey: 'create.occasion.newbaby', moment: 'balloon' },
  { id: 'getwell', labelKey: 'create.occasion.getwell', moment: 'sprig' },
  { id: 'friendship', labelKey: 'design.friendship', moment: 'sunflower' },
  { id: 'flowers', labelKey: 'design.flowers', moment: 'blossom' },
  { id: 'luxury', labelKey: 'design.luxury', moment: 'sparkle' },
  { id: 'parents', labelKey: 'design.parents', moment: 'bouquet' },
];

/** Every drawn illustration a card template can use on a cover or inside. */
export type CardTemplateArt =
  | 'floral-arch'
  | 'confetti'
  | 'cake'
  | 'hearts'
  | 'lace'
  | 'botanical'
  | 'gilded'
  | 'pine'
  | 'snow'
  | 'stars'
  | 'flourish'
  | 'laurel'
  | 'sunburst'
  | 'balloons'
  | 'sparkle-trail'
  | 'moon'
  | 'wings'
  | 'marble'
  /* Original character illustrations added for MAGIC MOMENTS. */
  | 'santa'
  | 'gifts'
  | 'snowman'
  | 'reindeer'
  | 'nativity'
  | 'star-bethlehem'
  | 'radiant-cross'
  | 'dove-branch'
  | 'puppy'
  | 'paw-trail'
  | 'kitten'
  | 'yarn'
  | 'bunny'
  | 'clover'
  | 'dinosaur'
  | 'dino-tracks'
  | 'princess'
  | 'prince'
  | 'castle'
  | 'fairy'
  | 'unicorn'
  | 'rainbow'
  | 'dragon'
  | 'wizard'
  | 'party-bear'
  | 'cupcake';

/** Everything a chosen card template contributes to the card itself. */
export interface CardTemplateDesignSettings {
  occasion: OccasionId;
  theme: ThemeId;
  stickers: MomentName[];
  soundtrack: SoundtrackId;
}

/** The character illustrations that belong to one card template. */
export interface CardTemplateCharacterArt {
  /** The character illustration printed on the front cover. */
  front: CardTemplateArt;
  /** The matching character or motif printed on the message page. */
  interior: CardTemplateArt;
}

interface CardTemplateDefinition {
  /** The stable greeting-card template id. Never shared with backgrounds. */
  cardTemplateId: string;
  /** Browsing category in the card-template gallery. */
  category: CardTemplateCategoryId;
  /** Occasion the card belongs to in the storybook journey. */
  occasion: OccasionId;
  /** Proper name shown under the thumbnail. */
  name: string;
  /** The front-cover artwork. Never used as a surrounding background. */
  frontCoverArt: CardTemplateArt;
  /** The matching interior artwork. Never used as a surrounding background. */
  interiorArt: CardTemplateArt;
  /** Palette, pattern and typography all come from this theme. */
  theme: ThemeId;
  stickers: MomentName[];
  soundtrack: SoundtrackId;
  sample: string;
  /** Optional raster preview. The house templates are vector, so this is null. */
  previewImage?: string | null;
}

export interface CardTemplate extends CardTemplateDefinition {
  previewImage: string | null;
  characterIllustrations: CardTemplateCharacterArt;
  designSettings: CardTemplateDesignSettings;
}

const CARD_TEMPLATE_DEFINITIONS: CardTemplateDefinition[] = [
  /* Birthday and celebration */
  { cardTemplateId: 'confetti-day', category: 'birthday', occasion: 'birthday', name: 'Confetti Day', frontCoverArt: 'confetti', interiorArt: 'balloons', theme: 'sunlit', stickers: ['balloon', 'gift', 'confetti'], soundtrack: 'sparkle-lullaby', sample: 'Leo' },
  { cardTemplateId: 'midnight-wish', category: 'birthday', occasion: 'birthday', name: 'Midnight Wish', frontCoverArt: 'cake', interiorArt: 'stars', theme: 'midnight-bloom', stickers: ['moon', 'sparkle', 'cake'], soundtrack: 'sparkle-lullaby', sample: 'Amara' },
  { cardTemplateId: 'birthday-buddies', category: 'birthday', occasion: 'birthday', name: 'Birthday Buddies', frontCoverArt: 'party-bear', interiorArt: 'balloons', theme: 'sunlit', stickers: ['balloon', 'cake', 'star'], soundtrack: 'sparkle-lullaby', sample: 'Zoe' },
  { cardTemplateId: 'dino-roar', category: 'birthday', occasion: 'birthday', name: 'Dino Roar', frontCoverArt: 'dinosaur', interiorArt: 'dino-tracks', theme: 'sunlit', stickers: ['confetti', 'star', 'balloon'], soundtrack: 'confetti-morning', sample: 'Max' },
  { cardTemplateId: 'little-spark', category: 'birthday', occasion: 'justbecause', name: 'Little Spark', frontCoverArt: 'sparkle-trail', interiorArt: 'stars', theme: 'starlit', stickers: ['twinkle', 'star', 'bear'], soundtrack: 'starlight-chimes', sample: 'Theo' },

  /* Christmas */
  { cardTemplateId: 'winter-warmth', category: 'christmas', occasion: 'christmas', name: 'Winter Warmth', frontCoverArt: 'pine', interiorArt: 'snow', theme: 'evergreen', stickers: ['tree', 'dove', 'sparkle'], soundtrack: 'gentle-morning', sample: 'Grandma' },
  { cardTemplateId: 'first-snow', category: 'christmas', occasion: 'christmas', name: 'First Snow', frontCoverArt: 'snow', interiorArt: 'snow', theme: 'frost', stickers: ['snowflake', 'sparkle'], soundtrack: 'starlight-chimes', sample: 'Elena' },
  { cardTemplateId: 'santa-visit', category: 'christmas', occasion: 'christmas', name: 'Santa’s Visit', frontCoverArt: 'santa', interiorArt: 'gifts', theme: 'evergreen', stickers: ['gift', 'tree', 'star'], soundtrack: 'gentle-morning', sample: 'Lily' },
  { cardTemplateId: 'snowman-smile', category: 'christmas', occasion: 'christmas', name: 'Snowman Smile', frontCoverArt: 'snowman', interiorArt: 'snow', theme: 'frost', stickers: ['snowflake', 'sparkle', 'heart'], soundtrack: 'starlight-chimes', sample: 'Noah' },
  { cardTemplateId: 'reindeer-lights', category: 'christmas', occasion: 'christmas', name: 'Reindeer Lights', frontCoverArt: 'reindeer', interiorArt: 'pine', theme: 'evergreen', stickers: ['tree', 'star', 'gift'], soundtrack: 'gentle-morning', sample: 'The Children' },

  /* Religious */
  { cardTemplateId: 'holy-night', category: 'religious', occasion: 'christmas', name: 'Holy Night', frontCoverArt: 'nativity', interiorArt: 'star-bethlehem', theme: 'midnight-bloom', stickers: ['star', 'dove', 'sparkle'], soundtrack: 'still-water', sample: 'Family' },
  { cardTemplateId: 'blessed-light', category: 'religious', occasion: 'getwell', name: 'Blessed Light', frontCoverArt: 'radiant-cross', interiorArt: 'dove-branch', theme: 'frost', stickers: ['dove', 'sprig', 'sparkle'], soundtrack: 'chapel-light', sample: 'Grandma' },

  /* Romance and love */
  { cardTemplateId: 'rose-letter', category: 'romance', occasion: 'valentines', name: 'Rose Letter', frontCoverArt: 'floral-arch', interiorArt: 'flourish', theme: 'rose-letters', stickers: ['rose', 'heart', 'butterfly'], soundtrack: 'velvet-moonlight', sample: 'Sam' },
  { cardTemplateId: 'two-hearts', category: 'romance', occasion: 'valentines', name: 'Two Hearts', frontCoverArt: 'hearts', interiorArt: 'hearts', theme: 'rose-letters', stickers: ['heart', 'rose'], soundtrack: 'warm-waltz', sample: 'You' },
  { cardTemplateId: 'always-us', category: 'romance', occasion: 'valentines', name: 'Always Us', frontCoverArt: 'flourish', interiorArt: 'floral-arch', theme: 'rose-letters', stickers: ['heart', 'rose'], soundtrack: 'warm-waltz', sample: 'Jamie' },
  { cardTemplateId: 'secret-admirer', category: 'romance', occasion: 'valentines', name: 'Secret Admirer', frontCoverArt: 'stars', interiorArt: 'stars', theme: 'starlit', stickers: ['star', 'heart'], soundtrack: 'starlight-chimes', sample: 'You' },

  /* Wedding */
  { cardTemplateId: 'forever-vows', category: 'wedding', occasion: 'wedding', name: 'Forever Vows', frontCoverArt: 'lace', interiorArt: 'floral-arch', theme: 'frost', stickers: ['ring', 'dove', 'blossom'], soundtrack: 'warm-waltz', sample: 'Priya & Dev' },
  { cardTemplateId: 'garden-vows', category: 'wedding', occasion: 'wedding', name: 'Garden Vows', frontCoverArt: 'botanical', interiorArt: 'lace', theme: 'evergreen', stickers: ['bouquet', 'clover', 'dove'], soundtrack: 'gentle-morning', sample: 'Ana & Tom' },
  { cardTemplateId: 'marble-gold', category: 'luxury', occasion: 'wedding', name: 'Marble & Gold', frontCoverArt: 'marble', interiorArt: 'gilded', theme: 'frost', stickers: ['ring', 'dove'], soundtrack: 'chapel-light', sample: 'Sofia & Marc' },

  /* Anniversary */
  { cardTemplateId: 'golden-year', category: 'anniversary', occasion: 'anniversary', name: 'Golden Year', frontCoverArt: 'gilded', interiorArt: 'laurel', theme: 'midnight-bloom', stickers: ['hearts', 'sparkle'], soundtrack: 'warm-waltz', sample: 'Mum & Dad' },
  { cardTemplateId: 'velvet-anniversary', category: 'anniversary', occasion: 'anniversary', name: 'Velvet Evening', frontCoverArt: 'hearts', interiorArt: 'flourish', theme: 'midnight-bloom', stickers: ['heart', 'rose', 'sparkle'], soundtrack: 'velvet-moonlight', sample: 'Sarah' },
  { cardTemplateId: 'gilded-frame', category: 'luxury', occasion: 'anniversary', name: 'Gilded Frame', frontCoverArt: 'gilded', interiorArt: 'marble', theme: 'midnight-bloom', stickers: ['sparkle', 'hearts'], soundtrack: 'velvet-moonlight', sample: 'Alexander' },

  /* Cute animals */
  { cardTemplateId: 'puppy-post', category: 'animals', occasion: 'birthday', name: 'Puppy Post', frontCoverArt: 'puppy', interiorArt: 'paw-trail', theme: 'sunlit', stickers: ['heart', 'sunflower', 'star'], soundtrack: 'gentle-morning', sample: 'Sam' },
  { cardTemplateId: 'kitten-cuddle', category: 'animals', occasion: 'justbecause', name: 'Kitten Cuddle', frontCoverArt: 'kitten', interiorArt: 'yarn', theme: 'rose-letters', stickers: ['heart', 'sparkle', 'butterfly'], soundtrack: 'rose-petal-waltz', sample: 'Mia' },
  { cardTemplateId: 'bunny-meadow', category: 'animals', occasion: 'justbecause', name: 'Bunny Meadow', frontCoverArt: 'bunny', interiorArt: 'clover', theme: 'sunlit', stickers: ['sprig', 'clover', 'blossom'], soundtrack: 'meadow-morning', sample: 'Ella' },
  { cardTemplateId: 'dino-buddy', category: 'animals', occasion: 'newbaby', name: 'Little Dino', frontCoverArt: 'dinosaur', interiorArt: 'dino-tracks', theme: 'evergreen', stickers: ['star', 'sprig', 'heart'], soundtrack: 'meadow-morning', sample: 'Baby Finn' },

  /* Princesses, princes and fantasy characters */
  { cardTemplateId: 'princess-dream', category: 'fantasy', occasion: 'birthday', name: 'Princess Dream', frontCoverArt: 'princess', interiorArt: 'castle', theme: 'rose-letters', stickers: ['crown', 'sparkle', 'star'], soundtrack: 'pixie-procession', sample: 'Ava' },
  { cardTemplateId: 'little-prince', category: 'fantasy', occasion: 'birthday', name: 'Little Prince', frontCoverArt: 'prince', interiorArt: 'castle', theme: 'starlit', stickers: ['crown', 'star', 'sparkle'], soundtrack: 'sparkle-lullaby', sample: 'Leo' },
  { cardTemplateId: 'fairy-garden', category: 'fantasy', occasion: 'justbecause', name: 'Fairy Garden', frontCoverArt: 'fairy', interiorArt: 'sparkle-trail', theme: 'starlit', stickers: ['twinkle', 'butterfly', 'blossom'], soundtrack: 'pixie-procession', sample: 'Ivy' },
  { cardTemplateId: 'unicorn-wish', category: 'fantasy', occasion: 'birthday', name: 'Unicorn Wish', frontCoverArt: 'unicorn', interiorArt: 'rainbow', theme: 'rose-letters', stickers: ['star', 'heart', 'butterfly'], soundtrack: 'sparkle-lullaby', sample: 'Sofia' },
  { cardTemplateId: 'dragon-friend', category: 'fantasy', occasion: 'justbecause', name: 'Dragon Friend', frontCoverArt: 'dragon', interiorArt: 'stars', theme: 'evergreen', stickers: ['star', 'moon', 'sprig'], soundtrack: 'velvet-moonlight', sample: 'Theo' },
  { cardTemplateId: 'wizard-wish', category: 'fantasy', occasion: 'birthday', name: 'Wizard Wish', frontCoverArt: 'wizard', interiorArt: 'stars', theme: 'midnight-bloom', stickers: ['moon', 'twinkle', 'star'], soundtrack: 'starlight-chimes', sample: 'Elias' },
  { cardTemplateId: 'moonlit-tale', category: 'fantasy', occasion: 'justbecause', name: 'Moonlit Tale', frontCoverArt: 'moon', interiorArt: 'stars', theme: 'midnight-bloom', stickers: ['moon', 'star', 'twinkle'], soundtrack: 'starlight-chimes', sample: 'Little One' },
  { cardTemplateId: 'fairy-wings', category: 'fantasy', occasion: 'birthday', name: 'Fairy Wings', frontCoverArt: 'wings', interiorArt: 'sparkle-trail', theme: 'starlit', stickers: ['butterfly', 'sparkle', 'twinkle'], soundtrack: 'pixie-procession', sample: 'Ivy' },

  /* Thank you */
  { cardTemplateId: 'simple-thanks', category: 'thankyou', occasion: 'thankyou', name: 'Simple Thanks', frontCoverArt: 'botanical', interiorArt: 'floral-arch', theme: 'evergreen', stickers: ['hands', 'sunflower'], soundtrack: 'gentle-morning', sample: 'Julia' },
  { cardTemplateId: 'warm-thanks', category: 'thankyou', occasion: 'thankyou', name: 'Warm Thanks', frontCoverArt: 'flourish', interiorArt: 'botanical', theme: 'rose-letters', stickers: ['blossom', 'coffee', 'hands'], soundtrack: 'warm-waltz', sample: 'Marta' },

  /* Congratulations */
  { cardTemplateId: 'proud-of-you', category: 'congratulations', occasion: 'congratulations', name: 'Proud of You', frontCoverArt: 'confetti', interiorArt: 'laurel', theme: 'sunlit', stickers: ['confetti', 'star', 'balloon'], soundtrack: 'sparkle-lullaby', sample: 'Ravi' },
  { cardTemplateId: 'laurel-crown', category: 'congratulations', occasion: 'congratulations', name: 'Laurel Crown', frontCoverArt: 'laurel', interiorArt: 'laurel', theme: 'evergreen', stickers: ['hands', 'star', 'clover'], soundtrack: 'confetti-morning', sample: 'Nadia' },
  { cardTemplateId: 'cupcake-cheer', category: 'congratulations', occasion: 'congratulations', name: 'Cupcake Cheer', frontCoverArt: 'cupcake', interiorArt: 'confetti', theme: 'sunlit', stickers: ['cake', 'confetti', 'star'], soundtrack: 'sparkle-lullaby', sample: 'Priya' },

  /* Friendship */
  { cardTemplateId: 'just-because', category: 'friendship', occasion: 'justbecause', name: 'Just Because', frontCoverArt: 'stars', interiorArt: 'moon', theme: 'midnight-bloom', stickers: ['sparkle', 'moon'], soundtrack: 'sparkle-lullaby', sample: 'You' },
  { cardTemplateId: 'sunny-hello', category: 'friendship', occasion: 'justbecause', name: 'Sunny Hello', frontCoverArt: 'sunburst', interiorArt: 'botanical', theme: 'sunlit', stickers: ['sunflower', 'butterfly', 'coffee'], soundtrack: 'gentle-morning', sample: 'Maya' },

  /* Children and new baby */
  { cardTemplateId: 'tiny-feet', category: 'newbaby', occasion: 'newbaby', name: 'Tiny Feet', frontCoverArt: 'balloons', interiorArt: 'stars', theme: 'sunlit', stickers: ['bear', 'moon', 'star'], soundtrack: 'sparkle-lullaby', sample: 'Baby Iris' },

  /* Flowers and nature */
  { cardTemplateId: 'pressed-garden', category: 'flowers', occasion: 'justbecause', name: 'Pressed Garden', frontCoverArt: 'botanical', interiorArt: 'clover', theme: 'evergreen', stickers: ['sprig', 'blossom', 'clover'], soundtrack: 'meadow-morning', sample: 'Elena' },
  { cardTemplateId: 'petal-soft', category: 'flowers', occasion: 'thankyou', name: 'Petal Soft', frontCoverArt: 'floral-arch', interiorArt: 'botanical', theme: 'rose-letters', stickers: ['blossom', 'rose', 'butterfly'], soundtrack: 'rose-petal-waltz', sample: 'Grandma' },

  /* Get well soon */
  { cardTemplateId: 'healing-light', category: 'getwell', occasion: 'getwell', name: 'Healing Light', frontCoverArt: 'botanical', interiorArt: 'sunburst', theme: 'frost', stickers: ['sprig', 'dove', 'sparkle'], soundtrack: 'gentle-morning', sample: 'Ben' },
  { cardTemplateId: 'gentle-sun', category: 'getwell', occasion: 'getwell', name: 'Gentle Sun', frontCoverArt: 'sunburst', interiorArt: 'botanical', theme: 'sunlit', stickers: ['sunflower', 'sprig'], soundtrack: 'meadow-morning', sample: 'Aunt Rose' },

  /* Mother's and Father's Day */
  { cardTemplateId: 'for-mum', category: 'parents', occasion: 'thankyou', name: 'For Mum', frontCoverArt: 'floral-arch', interiorArt: 'botanical', theme: 'rose-letters', stickers: ['bouquet', 'blossom', 'heart'], soundtrack: 'rose-petal-waltz', sample: 'Mum' },
  { cardTemplateId: 'for-dad', category: 'parents', occasion: 'justbecause', name: 'For Dad', frontCoverArt: 'pine', interiorArt: 'sunburst', theme: 'evergreen', stickers: ['clover', 'coffee', 'star'], soundtrack: 'still-water', sample: 'Dad' },
];

/**
 * THE cardTemplates COLLECTION.
 *
 * This is the only collection the card gallery, the editor, the saved cards and
 * the shared links read card designs from. It contains no backgrounds and no
 * background image fields.
 */
export const cardTemplates: CardTemplate[] = CARD_TEMPLATE_DEFINITIONS.map((template) => ({
  ...template,
  previewImage: template.previewImage ?? null,
  characterIllustrations: {
    front: template.frontCoverArt,
    interior: template.interiorArt,
  },
  designSettings: {
    occasion: template.occasion,
    theme: template.theme,
    stickers: template.stickers,
    soundtrack: template.soundtrack,
  },
}));

const CARD_TEMPLATE_BY_ID = new Map(
  cardTemplates.map((template) => [template.cardTemplateId, template]),
);

export function cardTemplateOf(id?: string | null): CardTemplate | null {
  return id ? CARD_TEMPLATE_BY_ID.get(id) ?? null : null;
}

export function cardTemplatesIn(category: CardTemplateCategoryId | 'all'): CardTemplate[] {
  return category === 'all'
    ? cardTemplates
    : cardTemplates.filter((template) => template.category === category);
}
