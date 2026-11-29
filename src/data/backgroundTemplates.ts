import { BACKGROUNDS, type BackgroundCategoryId } from './backgrounds';
import { SCENES, type SceneGroup, type SceneOverlay } from './scenes';
import type { CardScene } from '../types';

/**
 * THE backgroundTemplates COLLECTION.
 *
 * One collection for everything that can sit behind and around the folded card:
 * the CSS-painted scenes and the painted photo backgrounds. Each entry owns its
 * own `backgroundTemplateId`, its gallery preview, its full background image
 * (null for a CSS-painted scene) and the crop/focus settings a card starts with.
 *
 * This collection never contains card artwork, never reads the card-template
 * collection, and its ids are never valid `selectedCardTemplateId` values.
 */

export interface BackgroundTemplateCrop {
  fit: 'cover' | 'contain';
  focusX: number;
  focusY: number;
  zoom: number;
}

export interface BackgroundTemplate {
  /** The stable surrounding-background id. Never shared with card templates. */
  backgroundTemplateId: string;
  name: string;
  /** A painted CSS scene or a painted photograph. */
  kind: 'painted' | 'photo';
  /** Browsing family in the background gallery. */
  group: SceneGroup;
  /** Photo family; painted scenes carry no photo category. */
  category: BackgroundCategoryId | 'painted';
  /** A short mood line under the gallery swatch. */
  mood: string;
  /** The gallery preview: the photo itself, or null for a painted scene. */
  previewImage: string | null;
  /** The full background picture; null when the scene is painted in CSS. */
  backgroundImage: string | null;
  /** The painted composition, when there is no picture. */
  paint: { bg: string; overlay: SceneOverlay } | null;
  /** Where a card's crop starts when this background is chosen. */
  defaultCrop: BackgroundTemplateCrop;
}

const DEFAULT_CROP: BackgroundTemplateCrop = { fit: 'cover', focusX: 50, focusY: 50, zoom: 1 };

const PAINTED: BackgroundTemplate[] = SCENES.map((scene) => ({
  backgroundTemplateId: scene.id,
  name: scene.name,
  kind: 'painted',
  group: scene.group,
  category: 'painted',
  mood: scene.mood,
  previewImage: null,
  backgroundImage: null,
  paint: { bg: scene.bg, overlay: scene.overlay },
  defaultCrop: { ...DEFAULT_CROP },
}));

const PHOTOS: BackgroundTemplate[] = BACKGROUNDS.map((asset) => ({
  backgroundTemplateId: asset.id,
  name: asset.name,
  kind: 'photo',
  group: asset.group,
  category: asset.category,
  mood: 'Painted background',
  previewImage: asset.src,
  backgroundImage: asset.src,
  paint: null,
  defaultCrop: { ...DEFAULT_CROP },
}));

/** The only collection the background gallery and the scene resolver read. */
export const backgroundTemplates: BackgroundTemplate[] = [...PAINTED, ...PHOTOS];

const BACKGROUND_TEMPLATE_BY_ID: Map<string, BackgroundTemplate> = new Map(
  backgroundTemplates.map((template) => [template.backgroundTemplateId, template]),
);

export function backgroundTemplateOf(id?: string | null): BackgroundTemplate | null {
  return id ? BACKGROUND_TEMPLATE_BY_ID.get(id) ?? null : null;
}

/** True only for ids that belong to the surrounding-background collection. */
export function isBackgroundTemplateId(id: unknown): id is string {
  return typeof id === 'string' && BACKGROUND_TEMPLATE_BY_ID.has(id);
}

/**
 * Turns a chosen background template into the value stored on the card.
 * A painted scene and a photo stay distinct kinds, so a card never confuses the
 * two when it is reopened or shared.
 */
export function cardSceneFromTemplate(template: BackgroundTemplate): CardScene {
  return {
    kind: template.kind === 'photo' ? 'photo' : 'scene',
    id: template.backgroundTemplateId,
    ...template.defaultCrop,
  };
}
