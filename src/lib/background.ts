import type { CSSProperties } from 'react';
import { BACKGROUND_BY_ID } from '../data/backgrounds';
import { themeOf } from '../data/themes';
import type { CardBackground, ThemeId } from '../types';

/** Uploads are capped on both sides of the wire so a photo can never stall a card. */
export const MAX_BACKGROUND_BYTES = 6 * 1024 * 1024;
export const BACKGROUND_ACCEPT = 'image/jpeg,image/png,image/webp';
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MIN_EDGE = 480;
const MAX_EDGE = 1600;

export const UPLOAD_KEY = /^[a-f0-9]{32,64}\.(jpg|png|webp)$/;

export type BackgroundError = 'type' | 'size' | 'small' | 'decode' | 'upload';

export const DEFAULT_VEIL = 0.62;

/** A gallery picture or an uploaded photo, resolved to a URL the card can use. */
export function backgroundSrc(background?: CardBackground | null): string | null {
  if (!background) return null;
  if (background.kind === 'gallery') return BACKGROUND_BY_ID.get(background.id)?.src ?? null;
  return UPLOAD_KEY.test(background.id) ? `/api/media/${background.id}` : null;
}

export function normalizeBackground(raw: unknown): CardBackground | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Partial<CardBackground>;
  if (value.kind !== 'gallery' && value.kind !== 'upload') return null;
  if (typeof value.id !== 'string' || !value.id) return null;
  if (value.kind === 'gallery' && !BACKGROUND_BY_ID.has(value.id)) return null;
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
    veil: number(value.veil, DEFAULT_VEIL, 0.35, 0.9),
  };
}

export function galleryBackground(id: string): CardBackground | null {
  if (!BACKGROUND_BY_ID.has(id)) return null;
  return { kind: 'gallery', id, fit: 'cover', focusX: 50, focusY: 50, zoom: 1, veil: DEFAULT_VEIL };
}

export function uploadBackground(key: string): CardBackground | null {
  if (!UPLOAD_KEY.test(key)) return null;
  return { kind: 'upload', id: key, fit: 'cover', focusX: 50, focusY: 50, zoom: 1, veil: DEFAULT_VEIL };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const value = Number.parseInt(full.slice(0, 6), 16);
  if (!Number.isFinite(value)) return [0, 0, 0];
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.min(1, Math.max(0, alpha)).toFixed(3)})`;
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

/**
 * The veil is the card's own paper laid over the photograph: dense where the
 * message sits so the type keeps the contrast of the original design, thinner
 * at the edges so the picture still reads. Dark papers darken the photo, light
 * papers lighten it, so cream-on-dark and ink-on-light both stay legible.
 */
export function veilRamp(
  theme: ThemeId,
  strength: number,
): { dark: boolean; colors: [string, string, string] } {
  const palette = themeOf(theme).bg;
  const dark = luminance(palette[1]) < 0.45;
  const sorted = [...palette].sort((a, b) => luminance(a) - luminance(b));
  const core = dark ? sorted[0] : sorted[2];
  const middle = palette[1];
  const clamp = (value: number) => Math.min(0.97, Math.max(0.18, value));
  return {
    dark,
    colors: [
      rgba(core, clamp(strength + (dark ? 0.27 : 0.32))),
      dark ? rgba(core, clamp(strength + 0.19)) : rgba(middle, clamp(strength + 0.26)),
      rgba(core, clamp(strength * 0.66)),
    ],
  };
}

export function veilGradient(theme: ThemeId, strength: number): string {
  const ramp = veilRamp(theme, strength);
  return `radial-gradient(92% 74% at 50% 44%, ${ramp.colors[0]} 0%, ${ramp.colors[1]} 54%, ${ramp.colors[2]} 100%)`;
}

/** Inline style for the photo layer itself. */
export function photoStyle(background: CardBackground): CSSProperties {
  const src = backgroundSrc(background);
  return {
    backgroundImage: src ? `url("${src}")` : undefined,
    backgroundPosition: `${background.focusX}% ${background.focusY}%`,
    backgroundSize: background.fit === 'contain' ? 'contain' : 'cover',
    '--photo-zoom': background.zoom,
  } as CSSProperties;
}

/** Reads a user's file, checks it and shrinks it to something a card can carry. */
export async function prepareUpload(
  file: File,
): Promise<{ blob: Blob; url: string; width: number; height: number } | { error: BackgroundError }> {
  if (!ALLOWED_TYPES.has(file.type)) return { error: 'type' };
  if (file.size > MAX_BACKGROUND_BYTES) return { error: 'size' };

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return { error: 'decode' };
  }

  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  if (Math.min(bitmap.width, bitmap.height) < MIN_EDGE) {
    bitmap.close();
    return { error: 'small' };
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    return { error: 'decode' };
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.87));
  if (!blob) return { error: 'decode' };
  if (blob.size > MAX_BACKGROUND_BYTES) return { error: 'size' };
  return { blob, url: URL.createObjectURL(blob), width, height };
}

/** Stores the photo in the card's own backend (R2) and returns its durable key. */
export async function uploadBackgroundPhoto(blob: Blob): Promise<string | null> {
  try {
    const response = await fetch('/api/media', {
      method: 'POST',
      headers: { 'content-type': blob.type || 'image/jpeg' },
      body: blob,
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { key?: string };
    return body.key && UPLOAD_KEY.test(body.key) ? body.key : null;
  } catch {
    return null;
  }
}

/** Decodes a background into an image the canvas exporters can draw. */
export async function loadBackgroundImage(background?: CardBackground | null): Promise<HTMLImageElement | null> {
  const src = backgroundSrc(background);
  if (!src || typeof Image === 'undefined') return null;
  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

/** Paints a photo across a page with the same fit / focus / zoom as the card. */
export function paintBackgroundPhoto(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  image: HTMLImageElement,
  background: CardBackground,
): void {
  const natural = image.naturalWidth || image.width;
  const naturalHeight = image.naturalHeight || image.height;
  if (!natural || !naturalHeight) return;

  const zoom = Math.min(2.2, Math.max(1, background.zoom));
  const coverScale = Math.max(width / natural, height / naturalHeight);
  const containScale = Math.min(width / natural, height / naturalHeight);
  const base = background.fit === 'contain' ? containScale : coverScale;
  const drawnWidth = natural * base * zoom;
  const drawnHeight = naturalHeight * base * zoom;
  const x = ((100 - background.focusX) / 100) * (width - drawnWidth);
  const y = ((100 - background.focusY) / 100) * (height - drawnHeight);

  if (background.fit === 'contain') {
    const theme = ctx.fillStyle;
    ctx.save();
    ctx.fillStyle = typeof theme === 'string' ? theme : '#000';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
  ctx.drawImage(image, x, y, drawnWidth, drawnHeight);
}
