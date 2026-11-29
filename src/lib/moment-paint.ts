import { momentDataUrl, momentKey, type MomentName } from '../data/moments';

/**
 * The exporters paint on a canvas, where an inline SVG component is invisible.
 * Each illustration is rasterised once from the very same shape data and then
 * cached, so a downloaded card carries the identical drawings.
 */
const loaded = new Map<MomentName, HTMLImageElement>();
const inFlight = new Map<MomentName, Promise<void>>();

function load(name: MomentName): Promise<void> {
  if (loaded.has(name)) return Promise.resolve();
  const existing = inFlight.get(name);
  if (existing) return existing;

  const promise = new Promise<void>((resolve) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      loaded.set(name, image);
      resolve();
    };
    // A failed decode must never break an export: the card simply keeps its
    // text and ornament, exactly as it would without stickers.
    image.onerror = () => resolve();
    image.src = momentDataUrl(name);
  });

  inFlight.set(name, promise);
  return promise;
}

/** Loads every illustration a card needs before the first frame is painted. */
export async function primeMoments(stickers: string[] | undefined): Promise<void> {
  if (!stickers?.length) return;
  const names = stickers.map((sticker) => momentKey(sticker)).filter((name): name is MomentName => !!name);
  await Promise.all(names.map((name) => load(name)));
}

/** Draws one sticker centred on a point, in canvas pixels. */
export function drawMoment(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  sticker: string,
  cx: number,
  cy: number,
  size: number,
): boolean {
  const name = momentKey(sticker);
  if (!name) return false;
  const image = loaded.get(name);
  if (!image) return false;
  ctx.drawImage(image, cx - size / 2, cy - size / 2, size, size);
  return true;
}
