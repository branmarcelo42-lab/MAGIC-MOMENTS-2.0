import type { CSSProperties } from 'react';
import { sceneOf, type Scene, type SceneOverlay } from '../data/scenes';
import { backgroundTemplateOf, cardSceneFromTemplate } from '../data/backgroundTemplates';
import { UPLOAD_KEY } from './background';
import type { CardScene } from '../types';

/**
 * Resolves a background that has a picture behind it: a painted background
 * gallery photo or the creator's own upload. CSS-painted scenes need none.
 */
export function sceneSrc(scene?: CardScene | null): string | null {
  if (!scene) return null;
  if (scene.kind === 'photo') return backgroundTemplateOf(scene.id)?.backgroundImage ?? null;
  if (scene.kind !== 'upload') return null;
  return UPLOAD_KEY.test(scene.id) ? `/api/media/${scene.id}` : null;
}

export function normalizeScene(raw: unknown): CardScene | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Partial<CardScene>;
  if (value.kind !== 'scene' && value.kind !== 'photo' && value.kind !== 'upload') return null;
  if (typeof value.id !== 'string' || !value.id) return null;
  /* The id must exist in the background collection and in the matching kind:
     a card-template id can never be loaded as a surrounding background. */
  const template = backgroundTemplateOf(value.id);
  if (value.kind === 'scene' && template?.kind !== 'painted') return null;
  if (value.kind === 'photo' && template?.kind !== 'photo') return null;
  if (value.kind === 'upload' && !UPLOAD_KEY.test(value.id)) return null;
  const number = (input: unknown, fallback: number, min: number, max: number) => {
    const parsed = typeof input === 'number' && Number.isFinite(input) ? input : fallback;
    return Math.min(max, Math.max(min, parsed));
  };
  return {
    kind: value.kind,
    id: value.id.slice(0, 80),
    fit: value.fit === 'contain' ? 'contain' : 'cover',
    focusX: number(value.focusX, 50, 0, 100),
    focusY: number(value.focusY, 50, 0, 100),
    zoom: number(value.zoom, 1, 1, 2.2),
  };
}

export function galleryScene(id: string): CardScene | null {
  const template = backgroundTemplateOf(id);
  if (!template || template.kind !== 'painted') return null;
  return cardSceneFromTemplate(template);
}

/** The proper name of a chosen background, for summaries and captions. */
export function backgroundTemplateName(scene?: CardScene | null): string | null {
  if (!scene) return null;
  return backgroundTemplateOf(scene.id)?.name ?? null;
}

export function uploadScene(key: string): CardScene | null {
  if (!UPLOAD_KEY.test(key)) return null;
  return { kind: 'upload', id: key, fit: 'cover', focusX: 50, focusY: 50, zoom: 1 };
}

/* ------------------------------------------------------------------ canvas */

/** Deterministic noise, so a scene exports exactly as it looked on screen. */
function seeded(seed: number): () => number {
  let value = seed % 2147483647;
  if (value <= 0) value += 2147483646;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

interface Stop {
  color: string;
  at: number;
}

/** Reads the stops out of one of the scene's own CSS gradient strings. */
function gradientStops(tokens: string[]): Stop[] {
  const stops: Stop[] = [];
  for (const token of tokens) {
    const match = /^(#[0-9a-f]{3,8})\s*([\d.]+)%$/i.exec(token.trim());
    if (match) stops.push({ color: match[1], at: Number.parseFloat(match[2]) / 100 });
  }
  return stops.length ? stops : [{ color: '#1b1040', at: 0 }, { color: '#0c0a24', at: 1 }];
}

function paintWash(ctx: CanvasRenderingContext2D, w: number, h: number, bg: string): void {
  const parts = /^(?:radial|linear)-gradient\((.+)\)$/.exec(bg)?.[1]
    ?.split(',')
    .map((part) => part.trim());
  if (!parts || !parts.length) {
    ctx.fillStyle = '#171030';
    ctx.fillRect(0, 0, w, h);
    return;
  }

  const stops = gradientStops(parts.slice(1));
  const radial = /^([\d.]+)%\s+([\d.]+)%\s+at\s+([\d.]+)%\s+([\d.]+)%$/.exec(parts[0]);

  if (radial) {
    const rx = (Number.parseFloat(radial[1]) / 100) * w;
    const ry = (Number.parseFloat(radial[2]) / 100) * h;
    const cx = (Number.parseFloat(radial[3]) / 100) * w;
    const cy = (Number.parseFloat(radial[4]) / 100) * h;
    if (rx <= 0 || ry <= 0) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    for (const stop of stops) gradient.addColorStop(Math.max(0, Math.min(1, stop.at)), stop.color);
    ctx.fillStyle = gradient;
    ctx.fillRect(-rx * 4, -rx * 4, rx * 8, rx * 8);
    ctx.restore();
    return;
  }

  const angle = /^(-?[\d.]+)deg$/.exec(parts[0]);
  const radians = ((angle ? Number.parseFloat(angle[1]) : 160) * Math.PI) / 180;
  const dx = Math.sin(radians);
  const dy = -Math.cos(radians);
  const length = Math.abs(w * dx) + Math.abs(h * dy);
  const gradient = ctx.createLinearGradient(
    w / 2 - (dx * length) / 2,
    h / 2 - (dy * length) / 2,
    w / 2 + (dx * length) / 2,
    h / 2 + (dy * length) / 2,
  );
  for (const stop of stops) gradient.addColorStop(Math.max(0, Math.min(1, stop.at)), stop.color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string): void {
  if (radius <= 0) return;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

/** The little lights and petals that give each scene its character. */
function paintOverlay(ctx: CanvasRenderingContext2D, w: number, h: number, overlay: SceneOverlay): void {
  ctx.save();
  const rand = seeded(overlay.length * 977 + 41);
  switch (overlay) {
    case 'petals': {
      for (let i = 0; i < 22; i += 1) {
        ctx.save();
        ctx.translate(rand() * w, rand() * h);
        ctx.rotate(rand() * Math.PI);
        ctx.fillStyle = `rgba(255, 226, 236, ${(0.14 + rand() * 0.26).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, w * (0.012 + rand() * 0.02), w * (0.005 + rand() * 0.008), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'bokeh': {
      for (let i = 0; i < 16; i += 1) {
        glow(ctx, rand() * w, rand() * h, w * (0.02 + rand() * 0.07), `rgba(255, 236, 200, ${(0.1 + rand() * 0.26).toFixed(3)})`);
      }
      break;
    }
    case 'forest': {
      const left = ctx.createLinearGradient(0, 0, w * 0.26, 0);
      left.addColorStop(0, 'rgba(4, 22, 18, 0.85)');
      left.addColorStop(1, 'rgba(4, 22, 18, 0)');
      ctx.fillStyle = left;
      ctx.fillRect(0, 0, w * 0.26, h);
      const right = ctx.createLinearGradient(w, 0, w * 0.74, 0);
      right.addColorStop(0, 'rgba(4, 22, 18, 0.85)');
      right.addColorStop(1, 'rgba(4, 22, 18, 0)');
      ctx.fillStyle = right;
      ctx.fillRect(w * 0.74, 0, w * 0.26, h);
      for (let i = 0; i < 12; i += 1) {
        glow(ctx, rand() * w, rand() * h, w * 0.012, `rgba(200, 255, 226, ${(0.3 + rand() * 0.4).toFixed(3)})`);
      }
      const floor = ctx.createLinearGradient(0, h * 0.7, 0, h);
      floor.addColorStop(0, 'rgba(3, 16, 13, 0)');
      floor.addColorStop(1, 'rgba(3, 16, 13, 0.7)');
      ctx.fillStyle = floor;
      ctx.fillRect(0, h * 0.7, w, h * 0.3);
      break;
    }
    case 'sparkle':
    case 'stars': {
      const count = overlay === 'stars' ? 90 : 26;
      for (let i = 0; i < count; i += 1) {
        const x = rand() * w;
        const y = rand() * h;
        const size = w * (overlay === 'stars' ? 0.0018 + rand() * 0.0022 : 0.005 + rand() * 0.006);
        ctx.fillStyle = rand() > 0.35 ? 'rgba(255, 255, 255, 0.9)' : 'rgba(255, 236, 180, 0.85)';
        if (overlay === 'stars') {
          ctx.beginPath();
          ctx.arc(x, y, size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 246, 214, 0.85)';
          ctx.lineWidth = Math.max(1, w * 0.0015);
          ctx.beginPath();
          ctx.moveTo(x - size * 3, y);
          ctx.lineTo(x + size * 3, y);
          ctx.moveTo(x, y - size * 3);
          ctx.lineTo(x, y + size * 3);
          ctx.stroke();
          ctx.restore();
        }
      }
      break;
    }
    case 'snow': {
      for (let i = 0; i < 80; i += 1) {
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.5 + rand() * 0.5).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(rand() * w, rand() * h, w * (0.0012 + rand() * 0.0026), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'confetti': {
      for (let i = 0; i < 34; i += 1) {
        ctx.save();
        ctx.translate(rand() * w, rand() * h);
        ctx.rotate(rand() * Math.PI);
        ctx.globalAlpha = 0.16 + rand() * 0.24;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 214, 140, 1)' : 'rgba(255, 255, 255, 1)';
        ctx.fillRect(-w * 0.006, -w * 0.0025, w * 0.012, w * 0.005);
        ctx.restore();
      }
      break;
    }
    case 'rays': {
      glow(ctx, w * 0.5, -h * 0.06, w * 0.62, 'rgba(255, 255, 255, 0.32)');
      ctx.save();
      ctx.translate(w * 0.5, -h * 0.06);
      for (let i = 0; i < 12; i += 1) {
        const spread = Math.PI * (0.2 + (i / 12) * 0.6);
        ctx.save();
        ctx.rotate(spread);
        const ray = ctx.createLinearGradient(0, 0, 0, h);
        ray.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
        ray.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = ray;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-w * 0.016, h);
        ctx.lineTo(w * 0.016, h);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      break;
    }
    case 'mist': {
      for (let i = 0; i < 6; i += 1) {
        glow(ctx, w * (0.1 + rand() * 0.8), h * (0.5 + rand() * 0.45), w * (0.14 + rand() * 0.2), 'rgba(255, 255, 255, 0.16)');
      }
      break;
    }
    case 'lace':
    default: {
      ctx.strokeStyle = 'rgba(255, 240, 210, 0.18)';
      ctx.lineWidth = Math.max(1, w * 0.0016);
      const step = w / 9;
      for (let x = step / 2; x < w; x += step) {
        ctx.beginPath();
        ctx.arc(x, 0, step * 0.34, 0, Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, h, step * 0.34, Math.PI, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
  }
  ctx.restore();
}

/** Draws an uploaded scene photo with the same fit / focus / zoom as the site. */
function paintScenePhoto(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  image: HTMLImageElement,
  scene: CardScene,
): void {
  const natural = image.naturalWidth || image.width;
  const naturalHeight = image.naturalHeight || image.height;
  if (!natural || !naturalHeight) return;
  const zoom = Math.min(2.2, Math.max(1, scene.zoom));
  const scale =
    (scene.fit === 'contain' ? Math.min(w / natural, h / naturalHeight) : Math.max(w / natural, h / naturalHeight)) * zoom;
  const drawnWidth = natural * scale;
  const drawnHeight = naturalHeight * scale;
  const x = ((100 - scene.focusX) / 100) * (w - drawnWidth);
  const y = ((100 - scene.focusY) / 100) * (h - drawnHeight);
  if (scene.fit === 'contain') {
    ctx.fillStyle = '#0c0a18';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(image, x, y, drawnWidth, drawnHeight);
}

/**
 * Paints the chosen room behind the card for the canvas exporters, exactly as
 * `SceneBackdrop` paints it on screen: the wash or uploaded photo, its little
 * lights, then the hush that keeps the card readable. The card artwork is not
 * touched by any of this.
 */
export function paintScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scene: CardScene,
  photo: HTMLImageElement | null = null,
): void {
  const painted: Scene | null = scene.kind === 'scene' ? sceneOf(scene.id) : null;
  ctx.save();
  if (painted) {
    paintWash(ctx, w, h, painted.bg);
    paintOverlay(ctx, w, h, painted.overlay);
  } else if (photo) {
    paintScenePhoto(ctx, w, h, photo, scene);
  } else {
    ctx.fillStyle = '#171030';
    ctx.fillRect(0, 0, w, h);
  }

  const hush = ctx.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, Math.max(w, h) * 0.78);
  hush.addColorStop(0, 'rgba(6, 4, 16, 0)');
  hush.addColorStop(0.7, 'rgba(6, 4, 16, 0.16)');
  hush.addColorStop(1, 'rgba(4, 3, 12, 0.46)');
  ctx.fillStyle = hush;
  ctx.fillRect(0, 0, w, h);
  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, 'rgba(4, 3, 12, 0.06)');
  base.addColorStop(1, 'rgba(4, 3, 12, 0.24)');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/** Decodes an uploaded scene into an image the canvas exporters can draw. */
export async function loadSceneImage(scene?: CardScene | null): Promise<HTMLImageElement | null> {
  const src = sceneSrc(scene);
  if (!src || typeof Image === 'undefined') return null;
  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

/** Inline style for an uploaded scene photo. */
export function scenePhotoStyle(scene: CardScene): CSSProperties {
  const src = sceneSrc(scene);
  return {
    backgroundImage: src ? `url("${src}")` : undefined,
    backgroundPosition: `${scene.focusX}% ${scene.focusY}%`,
    backgroundSize: scene.fit === 'contain' ? 'contain' : 'cover',
    '--scene-zoom': scene.zoom,
  } as CSSProperties;
}
