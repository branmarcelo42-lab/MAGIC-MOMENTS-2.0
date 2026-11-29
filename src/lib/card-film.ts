/**
 * The card film: the same folded greeting card the reveal page renders, drawn
 * into a canvas so it can be recorded as a video or a GIF.
 *
 * The fold is real geometry, not a transition: the cover is a plane hinged on
 * the spine, rotated about the fold axis, projected with perspective and drawn
 * strip by strip (the way a plane in perspective is drawn in 2D). Its back face
 * carries the card's liner, so the inside of the cover matches the design, and
 * the cover shades and casts a moving shadow as it turns.
 */
import { momentList } from '../data/moments';
import { drawMoment, primeMoments } from './moment-paint';
import { themeOf, type CardTheme } from '../data/themes';
import { translate, type TKey } from '../i18n/translations';
import type { CardScene, SharePayload, ThemeId } from '../types';
import { buildPalette, GifEncoder } from './gif';
import { loadBackgroundImage, paintBackgroundPhoto, veilRamp } from './background';
import { loadSceneImage, paintScene } from './scene';
import { canEncodeMp4, encodeFilmMp4 } from './card-video';

const SERIF = "'Cormorant Garamond', Georgia, 'Times New Roman', serif";
const SANS = "'Nunito', 'Segoe UI', system-ui, -apple-system, sans-serif";

/** World units: the card's width is 1000 and its height 1333.33 (3:4). */
const W = 1000;
const H = W * (4 / 3);
/** One CSS em of the card, matching `--lg` at desktop size. */
const EM = W * 0.0436;
const RADIUS = 1.6 * EM;

type Ctx = CanvasRenderingContext2D;

/* ------------------------------------------------------------------ colour */

function parseColor(input: string): [number, number, number, number] {
  const value = input.trim();
  if (value.startsWith('#')) {
    const hex = value.slice(1);
    const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
    return [
      parseInt(full.slice(0, 2), 16),
      parseInt(full.slice(2, 4), 16),
      parseInt(full.slice(4, 6), 16),
      full.length === 8 ? parseInt(full.slice(6, 8), 16) / 255 : 1,
    ];
  }
  const rgba = /rgba?\(([^)]+)\)/.exec(value);
  if (rgba) {
    const parts = rgba[1].split(/[,/]/).map((part) => Number.parseFloat(part.trim()));
    return [parts[0] || 0, parts[1] || 0, parts[2] || 0, parts[3] === undefined ? 1 : parts[3]];
  }
  return [255, 255, 255, 1];
}

function rgba(color: string, alpha: number): string {
  const [r, g, b, a] = parseColor(color);
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${Math.max(0, Math.min(1, a * alpha))})`;
}

/** CSS `color-mix(in srgb, a weight, b)` — weight is the share of `a`. */
function mix(a: string, b: string, weight: number): string {
  const [ar, ag, ab, aa] = parseColor(a);
  const [br, bg, bb, ba] = parseColor(b);
  const w = Math.max(0, Math.min(1, weight));
  return `rgba(${Math.round(ar * w + br * (1 - w))}, ${Math.round(ag * w + bg * (1 - w))}, ${Math.round(
    ab * w + bb * (1 - w),
  )}, ${(aa * w + ba * (1 - w)).toFixed(3)})`;
}

/* ------------------------------------------------------------------ shapes */

function roundRectPath(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.max(0, Math.min(r, Math.min(w, h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/** Rounded rect with independent corners: [top-left, top-right, bottom-right, bottom-left]. */
function roundedPath(ctx: Ctx, x: number, y: number, w: number, h: number, radii: [number, number, number, number]): void {
  const limit = Math.min(w, h) / 2;
  const [tl, tr, br, bl] = radii.map((radius) => Math.max(0, Math.min(radius, limit))) as [number, number, number, number];
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}

let grain: CanvasPattern | null = null;

function grainPattern(ctx: Ctx): CanvasPattern | null {
  if (grain) return grain;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  if (!g) return null;
  const image = g.createImageData(size, size);
  let seed = 20240517;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < image.data.length; i += 4) {
    const value = Math.floor(rand() * 255);
    image.data[i] = value;
    image.data[i + 1] = value;
    image.data[i + 2] = value;
    image.data[i + 3] = 46;
  }
  g.putImageData(image, 0, 0);
  const created = ctx.createPattern(canvas, 'repeat');
  grain = created;
  return created;
}

function paintGrain(ctx: Ctx, w: number, h: number, theme: CardTheme): void {
  const pattern = grainPattern(ctx);
  if (!pattern) return;
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = theme.bg[0].toLowerCase() > '#8' ? 0.18 : 0.5;
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/* -------------------------------------------------------------------- paper */

function paintPaper(ctx: Ctx, w: number, h: number, theme: CardTheme, liner = false): void {
  const angle = (150 * Math.PI) / 180;
  const dx = Math.sin(angle);
  const dy = -Math.cos(angle);
  const len = Math.abs(w * dx) + Math.abs(h * dy);
  const gradient = ctx.createLinearGradient(
    w / 2 - (dx * len) / 2,
    h / 2 - (dy * len) / 2,
    w / 2 + (dx * len) / 2,
    h / 2 + (dy * len) / 2,
  );
  gradient.addColorStop(0, theme.bg[0]);
  gradient.addColorStop(0.52, theme.bg[1]);
  gradient.addColorStop(1, theme.bg[2]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);

  if (liner) {
    const veil = ctx.createLinearGradient(0, 0, 0, h);
    veil.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
    veil.addColorStop(0.5, 'rgba(0, 0, 0, 0.05)');
    veil.addColorStop(1, 'rgba(0, 0, 0, 0.2)');
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, w, h);
  } else {
    const glow = ctx.createRadialGradient(w * 0.5, h * 0.12, 10, w * 0.5, h * 0.12, w * 0.9);
    glow.addColorStop(0, rgba('#ffffff', 0.07));
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  }
}

function seeded(seed: number): () => number {
  let value = seed % 2147483647;
  if (value <= 0) value += 2147483646;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function paintPattern(ctx: Ctx, w: number, h: number, theme: CardTheme, seed: number): void {
  ctx.save();
  const rand = seeded(seed);
  switch (theme.pattern) {
    case 'bloom': {
      const spots = [
        [0.18, 0.12, 0.2],
        [0.82, 0.22, 0.15],
        [0.24, 0.84, 0.23],
        [0.88, 0.76, 0.17],
      ];
      for (const [x, y, r] of spots) {
        const g = ctx.createRadialGradient(w * x, h * y, 0, w * x, h * y, w * r);
        g.addColorStop(0, theme.accentSoft);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      break;
    }
    case 'petals': {
      const petals = [
        [0.2, 0.18, 0.52, 0.26],
        [0.84, 0.74, 0.44, 0.22],
        [0.7, 0.16, 0.36, 0.18],
      ];
      petals.forEach(([x, y, rx, ry], index) => {
        ctx.save();
        ctx.translate(w * x, h * y);
        ctx.rotate((index - 1) * 0.4);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(w * rx, h * ry));
        g.addColorStop(0, index === 2 ? 'rgba(255,255,255,0.3)' : theme.accentSoft);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(0, 0, w * rx, h * ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      break;
    }
    case 'leaves': {
      const leaves = [
        [0.12, 0.26, 0.46, 0.2, 0.2],
        [0.9, 0.6, 0.4, 0.18, 0.16],
        [0.62, 0.92, 0.32, 0.16, 0.08],
      ];
      leaves.forEach(([x, y, rx, ry, alpha]) => {
        const g = ctx.createRadialGradient(w * x, h * y, 0, w * x, h * y, Math.max(w * rx, h * ry));
        g.addColorStop(0, rgba('#E2BC72', alpha));
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(w * x, h * y, w * rx, h * ry, -0.5, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }
    case 'stars': {
      for (let i = 0; i < 70; i += 1) {
        const x = rand() * w;
        const y = rand() * h;
        const size = 0.6 + rand() * 1.8;
        ctx.fillStyle = rand() > 0.45 ? 'rgba(255,255,255,0.9)' : rgba(theme.accent, 0.9);
        ctx.beginPath();
        ctx.arc(x, y, size * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'rays': {
      const g = ctx.createRadialGradient(w * 0.5, -h * 0.1, 0, w * 0.5, -h * 0.1, w * 1.1);
      g.addColorStop(0, 'rgba(255,255,255,0.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w * 0.5, -h * 0.1);
      for (let i = 0; i < 14; i += 1) {
        const angle = Math.PI * (0.18 + (i / 14) * 0.64);
        ctx.save();
        ctx.rotate(angle);
        const ray = ctx.createLinearGradient(0, 0, 0, h * 1.2);
        ray.addColorStop(0, 'rgba(255,255,255,0.3)');
        ray.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = ray;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-w * 0.02, h * 1.2);
        ctx.lineTo(w * 0.02, h * 1.2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      break;
    }
    case 'flakes':
    default: {
      for (let i = 0; i < 46; i += 1) {
        const x = rand() * w;
        const y = rand() * h;
        const size = 0.8 + rand() * 2.2;
        ctx.fillStyle = rgba('#ffffff', 0.55 + rand() * 0.35);
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
      }
      const veil = ctx.createLinearGradient(0, 0, 0, h * 0.7);
      veil.addColorStop(0, 'rgba(255,255,255,0.16)');
      veil.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, w, h);
      break;
    }
  }
  ctx.restore();
}

/* -------------------------------------------------------------------- text */

interface TypeOptions {
  size: number;
  weight?: number;
  family?: string;
  color?: string;
  tracking?: number;
  upper?: boolean;
  italic?: boolean;
}

function fontOf(options: TypeOptions): string {
  const style = options.italic ? 'italic ' : '';
  return `${style}${options.weight ?? 600} ${options.size}px ${options.family ?? SERIF}`;
}

/** Draws text from its top edge; returns the height it occupies. */
function drawType(ctx: Ctx, text: string, x: number, y: number, options: TypeOptions, align: CanvasTextAlign = 'center'): number {
  const content = options.upper ? text.toUpperCase() : text;
  const height = options.size * 1.2;
  ctx.save();
  ctx.font = fontOf(options);
  ctx.fillStyle = options.color ?? '#fff';
  ctx.textBaseline = 'top';
  ctx.textAlign = align;
  if (!options.tracking) {
    ctx.fillText(content, x, y);
  } else {
    const chars = [...content];
    const spacing = options.tracking * options.size;
    const widths = chars.map((char) => ctx.measureText(char).width);
    const total = widths.reduce((sum, width) => sum + width, 0) + spacing * Math.max(0, chars.length - 1);
    let cursor = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
    for (let i = 0; i < chars.length; i += 1) {
      ctx.fillText(chars[i], cursor + widths[i] / 2, y);
      cursor += widths[i] + spacing;
    }
  }
  ctx.restore();
  return height;
}

function wrapText(ctx: Ctx, text: string, maxWidth: number, options: TypeOptions): string[] {
  ctx.font = fontOf(options);
  const spacing = (options.tracking ?? 0) * options.size;
  const widthOf = (line: string) => ctx.measureText(line).width + spacing * Math.max(0, line.length - 1);
  const lines: string[] = [];
  for (const paragraph of text.split(/\n/)) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (!words.length) {
      lines.push('');
      continue;
    }
    let line = '';
    for (const word of words) {
      const attempt = line ? `${line} ${word}` : word;
      if (widthOf(attempt) > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = attempt;
      }
    }
    if (line) lines.push(line);
  }
  return lines.length ? lines : [''];
}

function drawParagraph(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  options: TypeOptions,
  lineHeight: number,
): number {
  const lines = wrapText(ctx, text, maxWidth, options);
  const step = options.size * lineHeight;
  let cursor = y;
  for (const line of lines) {
    drawType(ctx, line, x, cursor, options);
    cursor += step;
  }
  return cursor - y;
}

/** ✦ between two hairlines, as on the printed cover. */
function drawRule(ctx: Ctx, cx: number, y: number, width: number, color: string, glyph = '✦', size = 0.85 * EM): number {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 1.2;
  const gap = size * 0.9;
  ctx.beginPath();
  ctx.moveTo(cx - width / 2, y + size / 2);
  ctx.lineTo(cx - gap, y + size / 2);
  ctx.moveTo(cx + gap, y + size / 2);
  ctx.lineTo(cx + width / 2, y + size / 2);
  ctx.stroke();
  ctx.restore();
  drawType(ctx, glyph, cx, y, { size, color, family: SERIF });
  return size * 1.25;
}

/* ------------------------------------------------------------------- pages */

interface FilmTexts {
  occasion: string;
  forLine: string;
  fromLine: string;
  tagline: string;
}

function textsFor(payload: SharePayload): FilmTexts {
  const t = (key: TKey, vars?: Record<string, string | number>) => translate(payload.l, key, vars);
  return {
    occasion: t('create.occasion.' + payload.o as TKey),
    forLine: t('reveal.for', { recipient: payload.r || '—' }),
    fromLine: t('reveal.from', { sender: payload.s || 'MAGIC MOMENTS' }),
    tagline: t('app.tagline'),
  };
}

function footer(ctx: Ctx, w: number, h: number, theme: CardTheme, tagline: string, scale: number): void {
  const pad = 1.7 * EM;
  const lineY = h - pad - (1.4 * EM + 0.72 * EM * 1.2 + 0.2 * EM + 0.68 * EM * 1.2) * scale;
  ctx.save();
  ctx.strokeStyle = rgba(theme.accent, 0.35);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(pad, lineY);
  ctx.lineTo(w - pad, lineY);
  ctx.stroke();
  ctx.restore();
  drawType(ctx, 'MAGIC MOMENTS', w / 2, lineY + 1.4 * EM * scale, {
    size: 0.72 * EM * scale,
    weight: 800,
    family: SANS,
    color: theme.accent,
    tracking: 0.24,
  }, 'center');
  drawType(ctx, tagline, w / 2, lineY + (1.4 * EM + 0.72 * EM * 1.2 + 0.2 * EM) * scale, {
    size: 0.68 * EM * scale,
    weight: 400,
    family: SANS,
    color: mix(theme.soft, theme.ink, 0.8),
    tracking: 0.1,
    upper: true,
  }, 'center');
}

/**
 * The sender's emojis sit around the card, not on it: above it, along both
 * sides and near the bottom corners, in the same six slots the reveal page
 * uses. Coordinates are fractions of the card's own box, so the arrangement
 * travels with the card as the camera does.
 */
const SCATTER_SLOTS: [number, number][] = [
  [0.06, -0.03],
  [0.9, 0.01],
  [-0.045, 0.4],
  [1.045, 0.52],
  [0.1, 1.025],
  [0.9, 0.985],
];

function drawScatter(ctx: Ctx, stickers: string[], alpha: number): void {
  if (alpha <= 0.01) return;
  const keys = momentList(stickers).slice(0, 6);
  if (!keys.length) return;
  const size = 1.9 * EM;
  ctx.save();
  ctx.globalAlpha = alpha;
  keys.forEach((key, index) => {
    const [sx, sy] = SCATTER_SLOTS[index];
    drawMoment(ctx, key, sx * W, sy * H, size);
  });
  ctx.restore();
}

function paintPhotoVeil(ctx: Ctx, w: number, h: number, themeId: ThemeId, strength: number): void {
  const ramp = veilRamp(themeId, strength);
  const glow = ctx.createRadialGradient(w / 2, h * 0.44, 0, w / 2, h * 0.44, Math.max(w, h) * 0.72);
  glow.addColorStop(0, ramp.colors[0]);
  glow.addColorStop(0.54, ramp.colors[1]);
  glow.addColorStop(1, ramp.colors[2]);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
}

function paintPhoto(ctx: Ctx, w: number, h: number, payload: SharePayload, photo: HTMLImageElement | null): boolean {
  if (!payload.bg || !photo) return false;
  paintBackgroundPhoto(ctx, w, h, photo, payload.bg);
  paintPhotoVeil(ctx, w, h, payload.t, payload.bg.veil);
  return true;
}

function paintCover(ctx: Ctx, theme: CardTheme, payload: SharePayload, texts: FilmTexts, photo: HTMLImageElement | null): void {
  const pad = 1.7 * EM;
  ctx.save();
  roundedPath(ctx, 0, 0, W, H, [0, RADIUS, RADIUS, 0]);
  ctx.clip();
  paintPaper(ctx, W, H, theme);
  const onPhoto = paintPhoto(ctx, W, H, payload, photo);
  ctx.globalAlpha = onPhoto ? 0.4 : 0.75;
  paintPattern(ctx, W, H, theme, 7);
  ctx.globalAlpha = 1;

  // A soft sheen across the upper left, like light on stock.
  const sheen = ctx.createLinearGradient(-W * 0.2, 0, W * 0.7, H * 0.6);
  sheen.addColorStop(0, 'rgba(255,255,255,0.2)');
  sheen.addColorStop(0.55, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W, H);

  // Foil frame and corner flourishes.
  ctx.strokeStyle = rgba(theme.accent, 0.45);
  ctx.lineWidth = 1.4;
  roundRectPath(ctx, 0.85 * EM, 0.85 * EM, W - 1.7 * EM, H - 1.7 * EM, 1.15 * EM);
  ctx.stroke();

  const corner = 1.5 * EM;
  const arm = 2 * EM;
  ctx.strokeStyle = rgba(theme.accent, 0.5);
  ctx.lineWidth = 1.2;
  const corners: [number, number, number, number][] = [
    [corner, corner, 1, 1],
    [W - corner, corner, -1, 1],
    [corner, H - corner, 1, -1],
    [W - corner, H - corner, -1, -1],
  ];
  for (const [x, y, sx, sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(x, y + sy * arm);
    ctx.lineTo(x, y);
    ctx.lineTo(x + sx * arm, y);
    ctx.stroke();
  }

  paintGrain(ctx, W, H, theme);

  const innerPad = pad + 0.9 * EM;
  const cx = W / 2;
  const avail = H - innerPad * 2;

  /* The printed occasion line is type only, exactly like the on-screen card. */
  const occasion = texts.occasion;
  const occasionOpts: TypeOptions = {
    size: 0.64 * EM,
    weight: 900,
    family: SANS,
    color: theme.accent,
    tracking: 0.24,
    upper: true,
  };
  const forOpts: TypeOptions = { size: 2.8 * EM, weight: 600, family: SERIF, color: theme.ink };
  const nameLines = wrapText(ctx, texts.forLine, W - innerPad * 2, forOpts);

  const occasionH = occasionOpts.size * 1.2;
  const ruleH = 0.85 * EM * 1.25;
  const forH = nameLines.length * 2.8 * EM * 1.05;
  const ornamentH = 2.1 * EM * 1.1;
  const footerH = 1.4 * EM + 0.72 * EM * 1.2 + 0.2 * EM + 0.68 * EM * 1.2;
  const parts = [occasionH, ruleH, forH, ornamentH, footerH].filter((value) => value > 0);
  const gap = Math.max(0.5 * EM, (avail - parts.reduce((sum, value) => sum + value, 0)) / (parts.length - 1));

  let y = innerPad;
  drawType(ctx, occasion, cx, y, occasionOpts);
  y += occasionH + gap;

  y += drawRule(ctx, cx, y, W * 0.82, theme.accent) + gap;

  for (const line of nameLines) {
    drawType(ctx, line, cx, y, forOpts);
    y += 2.8 * EM * 1.05;
  }
  y += gap;

  drawType(ctx, '❦', cx, y, { size: 2.1 * EM, color: theme.accent, family: SERIF });
  y += ornamentH + gap;

  // Footer pinned to the bottom edge, exactly as in the card component.
  const footerY = H - innerPad - footerH;
  ctx.save();
  ctx.strokeStyle = rgba(theme.accent, 0.35);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(innerPad, footerY);
  ctx.lineTo(W - innerPad, footerY);
  ctx.stroke();
  ctx.restore();
  drawType(ctx, 'MAGIC MOMENTS', cx, footerY + 1.4 * EM, {
    size: 0.6 * EM,
    weight: 800,
    family: SANS,
    color: theme.accent,
    tracking: 0.28,
  });
  drawType(ctx, texts.tagline, cx, footerY + 1.4 * EM + 0.6 * EM * 1.2 + 0.25 * EM, {
    size: 0.55 * EM,
    weight: 400,
    family: SANS,
    color: rgba(theme.soft, 0.85),
    tracking: 0.1,
    upper: true,
  });

  ctx.restore();
}

function paintInside(ctx: Ctx, theme: CardTheme, payload: SharePayload, texts: FilmTexts, messageScale: number, photo: HTMLImageElement | null): void {
  const length = payload.m.trim().length;
  const fit = length > 420 ? 'xlong' : length > 260 ? 'long' : length > 140 ? 'medium' : 'short';
  const pad = (fit === 'xlong' ? 1.35 : 1.7) * EM;
  const cx = W / 2;

  ctx.save();
  roundedPath(ctx, 0, 0, W, H, [0, RADIUS, RADIUS, 0]);
  ctx.clip();
  paintPaper(ctx, W, H, theme);
  const onPhoto = paintPhoto(ctx, W, H, payload, photo);
  ctx.globalAlpha = onPhoto ? 0.38 : 0.7;
  paintPattern(ctx, W, H, theme, 7);
  ctx.globalAlpha = 1;

  ctx.strokeStyle = rgba(theme.accent, 0.4);
  ctx.lineWidth = 1.3;
  roundRectPath(ctx, 0.9 * EM, 0.9 * EM, W - 1.8 * EM, H - 1.8 * EM, 1.1 * EM);
  ctx.stroke();

  paintGrain(ctx, W, H, theme);

  const maxWidth = W - pad * 2;
  let y = pad;

  drawType(ctx, texts.occasion, cx, y, {
    size: 0.82 * EM,
    weight: 800,
    family: SANS,
    color: theme.accent,
    tracking: 0.2,
    upper: true,
  });
  y += 0.82 * EM * 1.2;

  if (fit !== 'xlong') {
    y += 0.5 * EM;
    drawType(ctx, '✦', cx, y, { size: 1 * EM, color: theme.accent, family: SERIF });
    y += 1 * EM * 1.2 + 0.2 * EM;
  } else {
    y += 0.2 * EM;
  }

  const nameSize = (fit === 'long' || fit === 'xlong' ? 2.5 : 3.1) * EM;
  const nameOpts: TypeOptions = {
    size: payload.r.trim().length > 16 ? nameSize * 0.76 : nameSize,
    weight: 600,
    family: SERIF,
    color: theme.ink,
  };
  const nameLines = wrapText(ctx, payload.r || '—', maxWidth, nameOpts);
  for (const line of nameLines) {
    drawType(ctx, line, cx, y, nameOpts);
    y += nameOpts.size * 1.06;
  }

  const ruleTop = fit === 'xlong' ? 0.6 * EM : 1.05 * EM;
  const ruleBottom = fit === 'xlong' ? 0.75 * EM : 1.15 * EM;
  y += ruleTop;
  const ruleGradient = ctx.createLinearGradient(cx - 3 * EM, 0, cx + 3 * EM, 0);
  ruleGradient.addColorStop(0, 'rgba(255,255,255,0)');
  ruleGradient.addColorStop(0.5, rgba(theme.accent, 0.9));
  ruleGradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = ruleGradient;
  ctx.fillRect(cx - 3 * EM, y, 6 * EM, 1.2);
  y += ruleBottom;

  const messageSize = (fit === 'xlong' ? 0.98 : fit === 'long' ? 1.06 : fit === 'medium' ? 1.18 : 1.3) * EM * messageScale;
  const lineHeight = fit === 'xlong' ? 1.52 : fit === 'long' ? 1.56 : 1.62;
  const messageOpts: TypeOptions = {
    size: messageSize,
    weight: 400,
    family: SERIF,
    color: mix(theme.soft, theme.ink, 0.76),
  };
  y += drawParagraph(ctx, payload.m, cx, y, Math.min(maxWidth, (fit === 'xlong' ? 24 : 22) * EM), messageOpts, lineHeight);

  if (payload.s) {
    y += 1.1 * EM;
    drawType(ctx, `— ${payload.s}`, cx, y, {
      size: 0.86 * EM,
      weight: 700,
      family: SANS,
      color: theme.accent,
      tracking: 0.06,
    });
    y += 0.86 * EM * 1.2;
  }

  if (fit !== 'xlong') footer(ctx, W, H, theme, texts.tagline, 1);

  ctx.restore();
}

function paintLiner(ctx: Ctx, theme: CardTheme, texts: FilmTexts, payload: SharePayload, photo: HTMLImageElement | null): void {
  const inset = 1 * EM;
  const cx = W / 2;
  ctx.save();
  roundedPath(ctx, 0, 0, W, H, [RADIUS, 0, 0, RADIUS]);
  ctx.clip();
  paintPaper(ctx, W, H, theme, true);
  const onPhoto = paintPhoto(ctx, W, H, payload, photo);
  if (onPhoto) {
    const linerVeil = ctx.createLinearGradient(0, 0, 0, H);
    linerVeil.addColorStop(0, 'rgba(255,255,255,0.10)');
    linerVeil.addColorStop(0.5, 'rgba(0,0,0,0.05)');
    linerVeil.addColorStop(1, 'rgba(0,0,0,0.20)');
    ctx.fillStyle = linerVeil;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.globalAlpha = onPhoto ? 0.32 : 0.5;
  paintPattern(ctx, W, H, theme, 11);
  ctx.globalAlpha = 1;
  paintGrain(ctx, W, H, theme);

  // The liner panel, held inside the cover by a foil frame.
  roundRectPath(ctx, inset, inset, W - inset * 2, H - inset * 2, 0.7 * EM);
  ctx.fillStyle = theme.panel;
  ctx.fill();

  ctx.strokeStyle = rgba(theme.accent, 0.58);
  ctx.lineWidth = 1.6;
  roundRectPath(ctx, inset, inset, W - inset * 2, H - inset * 2, 0.7 * EM);
  ctx.stroke();

  ctx.strokeStyle = rgba(theme.accent, 0.26);
  ctx.lineWidth = 1;
  roundRectPath(ctx, inset + 0.55 * EM, inset + 0.55 * EM, W - (inset + 0.55 * EM) * 2, H - (inset + 0.55 * EM) * 2, 0.42 * EM);
  ctx.stroke();

  const forOpts: TypeOptions = { size: 2.05 * EM, weight: 600, family: SERIF, color: theme.ink };
  const lines = wrapText(ctx, texts.forLine, W - 2 * inset - 3 * EM, forOpts);
  const ornamentH = 1.4 * EM * 1.1;
  const gap = 0.7 * EM;
  const ruleH = 0.2 * EM;
  const noteH = 0.7 * EM * 1.2;
  const sealH = 2.6 * EM;
  const total = ornamentH + gap * 4 + lines.length * 2.05 * EM * 1.1 + ruleH + noteH + sealH;
  let y = (H - total) / 2 + 0.4 * EM;

  drawType(ctx, '❦', cx, y, { size: 1.4 * EM, color: rgba(theme.accent, 0.9), family: SERIF });
  y += ornamentH + gap;

  for (const line of lines) {
    drawType(ctx, line, cx, y, forOpts);
    y += 2.05 * EM * 1.1;
  }
  y += gap;

  const rule = ctx.createLinearGradient(cx - 1.6 * EM, 0, cx + 1.6 * EM, 0);
  rule.addColorStop(0, 'rgba(255,255,255,0)');
  rule.addColorStop(0.5, rgba(theme.accent, 0.85));
  rule.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = rule;
  ctx.fillRect(cx - 1.6 * EM, y, 3.2 * EM, 1.2);
  y += ruleH + gap;

  drawType(ctx, texts.fromLine, cx, y, {
    size: 0.7 * EM,
    weight: 800,
    family: SANS,
    color: theme.accent,
    tracking: 0.18,
    upper: true,
  });
  y += noteH + gap;

  const sealR = 1.3 * EM;
  const sealGradient = ctx.createRadialGradient(cx - sealR * 0.3, y + sealR * 0.7, sealR * 0.1, cx, y + sealR, sealR);
  sealGradient.addColorStop(0, mix(theme.accent, '#ffffff', 0.24));
  sealGradient.addColorStop(0.58, theme.accent);
  sealGradient.addColorStop(1, mix(theme.accent, '#241304', 0.72));
  ctx.fillStyle = sealGradient;
  ctx.beginPath();
  ctx.arc(cx, y + sealR, sealR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  drawType(ctx, '✦', cx, y + sealR - 0.62 * EM, { size: 1.1 * EM, color: '#2c1b08', family: SERIF });

  ctx.restore();
}

/* ------------------------------------------------------------------- stage */

export type FilmTimeline = 'video' | 'gif';

interface Timing {
  closed: number;
  open: number;
  spread: number;
  zoom: number;
  read: number;
}

const TIMINGS: Record<FilmTimeline, Timing> = {
  video: { closed: 1.0, open: 1.45, spread: 1.15, zoom: 1.0, read: 4.1 },
  gif: { closed: 0.55, open: 1.15, spread: 0.4, zoom: 0.65, read: 2.35 },
};

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

/** The card's own fold curve: cubic-bezier(0.32, 0.06, 0.24, 1). */
function foldEase(t: number): number {
  const x1 = 0.32, y1 = 0.06, x2 = 0.24, y2 = 1;
  const bezier = (a: number, b: number, s: number) => {
    const inv = 1 - s;
    return 3 * inv * inv * s * a + 3 * inv * s * s * b + s * s * s;
  };
  let low = 0;
  let high = 1;
  let s = t;
  for (let i = 0; i < 20; i += 1) {
    const x = bezier(x1, x2, s);
    if (Math.abs(x - t) < 0.0005) break;
    if (x < t) low = s;
    else high = s;
    s = (low + high) / 2;
  }
  return bezier(y1, y2, s);
}

function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export interface Film {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  duration: number;
  /** Draws the frame at `seconds` (0 .. duration). */
  draw(seconds: number): void;
  dispose(): void;
}

export interface FilmOptions {
  width: number;
  height: number;
  timeline?: FilmTimeline;
  /** Slow sparkle drift in the background; off for GIF so frames compress. */
  twinkle?: boolean;
  /** Decoded custom background, painted with the card exactly as the site does. */
  photo?: HTMLImageElement | null;
  /** The surrounding room, painted behind the card and kept stationary. */
  scene?: CardScene | null;
  /** Decoded upload for an uploaded scene. */
  scenePhoto?: HTMLImageElement | null;
}

export function createFilm(payload: SharePayload, options: FilmOptions): Film {
  const width = Math.round(options.width);
  const height = Math.round(options.height);
  const timing = TIMINGS[options.timeline ?? 'video'];
  const duration = timing.closed + timing.open + timing.spread + timing.zoom + timing.read;
  const theme = themeOf(payload.t);
  const texts = textsFor(payload);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Canvas unavailable');

  const makeTexture = (paint: (context: Ctx) => void): HTMLCanvasElement => {
    const texture = document.createElement('canvas');
    texture.width = W;
    texture.height = Math.ceil(H);
    const texCtx = texture.getContext('2d');
    if (texCtx) paint(texCtx);
    return texture;
  };

  const photo = options.photo ?? null;
  const cover = makeTexture((context) => paintCover(context, theme, payload, texts, photo));
  const liner = makeTexture((context) => paintLiner(context, theme, texts, payload, photo));
  const inside = makeTexture((context) => paintInside(context, theme, payload, texts, 1, photo));

  /* Composition: the closed card is centred on its own width; the open spread
     (cover folded out to the left, message page on the right) is centred on
     the spine; the reading shot fills the frame with the message page. */
  const margin = Math.min(28, width * 0.026);
  const closedScale = Math.min((width * 0.74) / W, (height * 0.74) / H);
  const spreadScale = Math.min((width - margin * 2) / (2 * W), (height * 0.9) / H);
  const readScale = Math.min((width * 0.9) / W, (height * 0.94) / H);
  const centreY = H / 2;
  const status = { t: 0 };

  const sparkles = (() => {
    const rand = seeded(91);
    return Array.from({ length: 64 }, () => ({
      x: rand(),
      y: rand(),
      size: 0.4 + rand() * 1.6,
      phase: rand() * Math.PI * 2,
      gold: rand() > 0.55,
    }));
  })();

  const paintBackground = (seconds: number) => {
    const scene = options.scene ?? null;
    if (scene) {
      /* The selected room, exactly as the reveal page paints it. It is drawn in
         screen space before the camera, so it stays put while the card turns. */
      paintScene(ctx, width, height, scene, options.scenePhoto ?? null);
    } else {
      const sky = ctx.createLinearGradient(0, 0, width * 0.4, height);
      sky.addColorStop(0, '#120B2B');
      sky.addColorStop(0.55, '#1B1040');
      sky.addColorStop(1, '#0C0720');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      const glow = ctx.createRadialGradient(width / 2, height * 0.46, 10, width / 2, height * 0.46, width * 0.78);
      glow.addColorStop(0, rgba('#F5C86B', 0.16));
      glow.addColorStop(0.55, rgba('#6C4FB8', 0.14));
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);
    }

    if (options.twinkle !== false) {
      for (const spark of sparkles) {
        const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(spark.phase + seconds * 0.9));
        ctx.fillStyle = spark.gold ? rgba('#F5C86B', 0.55 * twinkle) : rgba('#FFFFFF', 0.4 * twinkle);
        ctx.beginPath();
        ctx.arc(spark.x * width, spark.y * height, spark.size * (width / 1080) * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (!scene) {
      const vignette = ctx.createRadialGradient(width / 2, height / 2, height * 0.32, width / 2, height / 2, height * 0.92);
      vignette.addColorStop(0, 'rgba(0,0,0,0)');
      vignette.addColorStop(1, 'rgba(0,0,0,0.55)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, width, height);
    }
  };

  /* The emojis belong to the closed card's room; once the cover swings open the
     frame belongs to the message, so they fade with the turn. */
  const scatterAlpha = (seconds: number): number => {
    const { closed, open } = timing;
    if (seconds <= closed) return clamp01((seconds - 0.05) / 0.35);
    return 1 - clamp01((seconds - closed) / (open * 0.45));
  };

  const fold = (seconds: number): number => {
    const { closed, open } = timing;
    if (seconds <= closed) return 0;
    const progress = clamp01((seconds - closed) / open);
    let angle = Math.PI * foldEase(progress);
    if (progress >= 1) {
      const settle = seconds - (closed + open);
      angle = Math.PI + 0.05 * Math.exp(-7 * settle) * Math.sin(settle * 26);
    }
    return angle;
  };

  const camera = (seconds: number) => {
    const { closed, open, spread } = timing;
    const openEnd = closed + open;
    const zoomStart = openEnd + spread;
    const zoomEnd = zoomStart + timing.zoom;
    if (seconds <= closed) return { cx: W / 2, cy: centreY, scale: closedScale };
    if (seconds <= openEnd) {
      const k = easeInOut(clamp01((seconds - closed) / open));
      return {
        cx: W / 2 * (1 - k),
        cy: centreY,
        scale: closedScale + (spreadScale - closedScale) * k,
      };
    }
    if (seconds <= zoomStart) return { cx: 0, cy: centreY, scale: spreadScale };
    if (seconds <= zoomEnd) {
      const k = easeInOut(clamp01((seconds - zoomStart) / timing.zoom));
      return { cx: (W / 2) * k, cy: centreY, scale: spreadScale + (readScale - spreadScale) * k };
    }
    return { cx: W / 2, cy: centreY, scale: readScale };
  };

  const coverPoint = (u: number, angle: number) => {
    const depth = W * 3.2;
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    const factor = depth / Math.max(1, depth - u * sin);
    return { x: u * cos * factor, y: H / 2, factor };
  };

  const coverOutline = (angle: number) => {
    const points: { x: number; top: number; bottom: number }[] = [];
    const steps = 26;
    for (let i = 0; i <= steps; i += 1) {
      const u = (i / steps) * W;
      const p = coverPoint(u, angle);
      points.push({ x: p.x, top: H / 2 - (H / 2) * p.factor, bottom: H / 2 + (H / 2) * p.factor });
    }
    return points;
  };

  const drawCover = (angle: number) => {
    const points = coverOutline(angle);
    const back = Math.cos(angle) < 0;
    const texture = back ? liner : cover;

    // Paper thickness at the free edge, and the shadow the board drops.
    ctx.save();
    ctx.globalAlpha = Math.min(1, Math.abs(Math.sin(angle))) * 0.5;
    ctx.filter = `blur(${26 * (width / 1080)}px)`;
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.beginPath();
    points.forEach((point, index) => {
      const y = index === 0 ? point.top : point.top;
      if (index === 0) ctx.moveTo(point.x + 8, y + 18);
      else ctx.lineTo(point.x + 8, y + 18);
    });
    for (let i = points.length - 1; i >= 0; i -= 1) ctx.lineTo(points[i].x + 8, points[i].bottom + 18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    points.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.top);
      else ctx.lineTo(point.x, point.top);
    });
    for (let i = points.length - 1; i >= 0; i -= 1) ctx.lineTo(points[i].x, points[i].bottom);
    ctx.closePath();
    ctx.clip();

    const step = 3;
    const cos = Math.cos(angle);
    for (let u = 0; u < W; u += step) {
      const u0 = u;
      const u1 = Math.min(W, u + step);
      const a = coverPoint(u0, angle);
      const b = coverPoint(u1, angle);
      const left = Math.min(a.x, b.x);
      const span = Math.max(0.9, Math.abs(b.x - a.x) + 0.9);
      const factor = (a.factor + b.factor) / 2;
      const drawHeight = H * factor;
      const drawY = H / 2 - drawHeight / 2;
      const sourceX = back ? W - u1 : u0;
      const sourceW = u1 - u0;
      ctx.drawImage(texture, Math.max(0, sourceX), 0, sourceW, H, left, drawY, span, drawHeight);
    }

    // Light leaves a board that is turning edge-on; the liner is deepest at the
    // moment it swings past the light.
    const shade = back
      ? 0.05 + 0.42 * Math.max(0, 1 - (Math.PI - Math.abs(angle)) / (Math.PI / 2)) * 0.6
      : 0.08 * (1 - Math.abs(cos)) + 0.42 * (1 - Math.abs(cos));
    ctx.globalAlpha = 1;
    const shadeGradient = ctx.createLinearGradient(
      Math.min(points[0].x, points[points.length - 1].x),
      0,
      Math.max(points[0].x, points[points.length - 1].x),
      0,
    );
    shadeGradient.addColorStop(0, `rgba(0,0,0,${(shade * 0.7).toFixed(3)})`);
    shadeGradient.addColorStop(1, `rgba(0,0,0,${(shade * 1.25).toFixed(3)})`);
    ctx.fillStyle = shadeGradient;
    ctx.fillRect(-W, -H, W * 3, H * 3);

    // A bright hairline along the free edge, catching the light.
    ctx.globalAlpha = Math.min(1, Math.abs(Math.sin(angle))) * 0.55;
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.6 * (width / 1080);
    const edge = points[points.length - 1];
    ctx.beginPath();
    ctx.moveTo(edge.x, edge.top);
    ctx.lineTo(edge.x, edge.bottom);
    ctx.stroke();

    ctx.restore();
  };

  const drawFloorShadow = (angle: number) => {
    const openness = Math.sin(angle / 2);
    ctx.save();
    ctx.filter = `blur(${18 * (width / 1080)}px)`;
    ctx.fillStyle = `rgba(0,0,0,${0.38 + 0.2 * openness})`;
    ctx.beginPath();
    ctx.ellipse(W * 0.5 - (W / 2) * openness, H - 0.02 * H, W * 0.56, H * 0.045, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const drawShadowOnPage = (angle: number) => {
    const k = Math.max(0, Math.cos(angle));
    if (k <= 0.02) return;
    ctx.save();
    roundRectPath(ctx, 0, 0, W, H, RADIUS);
    ctx.clip();
    const shade = ctx.createLinearGradient(0, 0, W * k * 0.9, 0);
    shade.addColorStop(0, `rgba(0,0,0,${0.5 * Math.pow(k, 1.4)})`);
    shade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  };

  /* The crease where the cover turns: the page just inside the fold catches a
     little light and a little shadow, exactly as it does in the reveal page. */
  const drawCrease = (angle: number) => {
    const open = clamp01((Math.abs(angle) - Math.PI / 2) / (Math.PI / 2));
    if (open <= 0.02) return;
    const width = 28;
    const crease = ctx.createLinearGradient(0, 0, width, 0);
    crease.addColorStop(0, 'rgba(0,0,0,0.34)');
    crease.addColorStop(0.3, 'rgba(0,0,0,0.12)');
    crease.addColorStop(0.56, 'rgba(255,255,255,0.16)');
    crease.addColorStop(0.82, 'rgba(255,255,255,0.04)');
    crease.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.globalAlpha = open;
    roundedPath(ctx, 0, 0, W, H, [0, RADIUS, RADIUS, 0]);
    ctx.clip();
    ctx.fillStyle = crease;
    ctx.fillRect(0, 0, width, H);
    ctx.restore();
  };

  const drawTitle = (seconds: number) => {
    const { closed, open } = timing;
    const zoomStart = closed + open + timing.spread;
    const appear = clamp01((seconds - closed * 0.55) / 0.5);
    const leave = 1 - clamp01((seconds - zoomStart + 0.15) / 0.5);
    const alpha = Math.min(appear, leave) * (seconds > closed ? 1 : 0);
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `800 ${Math.round(width * 0.022)}px ${SANS}`;
    ctx.fillStyle = rgba('#F5C86B', 0.92);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const label = texts.forLine.toUpperCase();
    ctx.letterSpacing = `${Math.round(width * 0.006)}px`;
    ctx.fillText(label, width / 2, height * 0.055);
    ctx.letterSpacing = '0px';
    ctx.restore();
  };

  const draw = (seconds: number) => {
    status.t = seconds;
    const time = Math.max(0, Math.min(duration, seconds));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    paintBackground(time);

    const view = camera(time);
    ctx.save();
    ctx.setTransform(view.scale, 0, 0, view.scale, width / 2 - view.cx * view.scale, height / 2 - view.cy * view.scale);

    const angle = fold(time);
    drawFloorShadow(angle);
    drawScatter(ctx, payload.k, scatterAlpha(time));
    ctx.drawImage(inside, 0, 0);
    drawShadowOnPage(angle);
    drawCover(angle);
    drawCrease(angle);

    ctx.restore();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawTitle(time);
  };

  return {
    canvas,
    width,
    height,
    duration,
    draw,
    dispose() {
      cover.width = 1;
      liner.width = 1;
      inside.width = 1;
    },
  };
}

/* ----------------------------------------------------------------- exports */

export const FILM = {
  width: 1080,
  height: 1350,
  gifWidth: 540,
  gifHeight: 675,
  gifFps: 10,
} as const;

export interface FilmSupport {
  ok: boolean;
  mp4: boolean;
  reason: string;
}

/* Chromium reports the full "avc1 + mp4a" string as supported but refuses to
   build a recorder from it, so the candidates are tested by construction in
   `startRecorder` too, and the audio track is muxed in automatically. */
const MP4_TYPES = ['video/mp4;codecs=avc1', 'video/mp4', 'video/mp4;codecs=avc1.4D401F'];
const WEBM_TYPES = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];

function pickType(types: string[]): string {
  if (typeof MediaRecorder === 'undefined') return '';
  return types.find((type) => {
    try {
      return MediaRecorder.isTypeSupported(type);
    } catch {
      return false;
    }
  }) ?? '';
}

export function filmSupport(): FilmSupport {
  if (typeof window === 'undefined') return { ok: false, mp4: false, reason: 'unsupported' };
  /* WebCodecs writes a proper MP4 on its own, so a browser without an MP4
     MediaRecorder can still produce one. */
  if (canEncodeMp4()) return { ok: true, mp4: true, reason: 'webcodecs' };
  if (typeof MediaRecorder === 'undefined') return { ok: false, mp4: false, reason: 'unsupported' };
  const mp4 = pickType(MP4_TYPES);
  if (mp4) return { ok: true, mp4: true, reason: mp4 };
  const webm = pickType(WEBM_TYPES);
  if (webm) return { ok: true, mp4: false, reason: webm };
  return { ok: false, mp4: false, reason: 'unsupported' };
}

export async function loadFilmFonts(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  const faces = [
    `600 40px 'Cormorant Garamond'`,
    `400 40px 'Cormorant Garamond'`,
    `700 40px 'Nunito'`,
    `800 40px 'Nunito'`,
    `900 40px 'Nunito'`,
    `400 40px 'Nunito'`,
  ];
  try {
    await Promise.all(faces.map((face) => document.fonts.load(face)));
    await document.fonts.ready;
  } catch {
    /* the system serif is an acceptable fallback */
  }
}

export interface VideoResult {
  blob: Blob;
  extension: 'mp4' | 'webm';
  mime: string;
  seconds: number;
  hasAudio: boolean;
  /** Which codec carried the soundtrack, if there is one. */
  audioCodec?: 'aac' | 'opus' | null;
}

export interface FilmProgress {
  stage: 'prepare' | 'record' | 'gif' | 'done';
  value: number;
}

/** Builds a recorder that this browser will actually accept for this stream. */
function startRecorder(stream: MediaStream): MediaRecorder {
  const options: MediaRecorderOptions = {
    videoBitsPerSecond: 6_500_000,
    audioBitsPerSecond: 128_000,
  };
  const wanted = [...MP4_TYPES, ...WEBM_TYPES];
  for (const mimeType of wanted) {
    try {
      if (!MediaRecorder.isTypeSupported(mimeType)) continue;
      return new MediaRecorder(stream, { ...options, mimeType });
    } catch {
      /* try the next container */
    }
  }
  try {
    return new MediaRecorder(stream, options);
  } catch {
    return new MediaRecorder(stream);
  }
}

function mountCanvas(canvas: HTMLCanvasElement): void {
  canvas.style.position = 'fixed';
  canvas.style.left = '-10000px';
  canvas.style.top = '0';
  canvas.style.width = '2px';
  canvas.style.height = '2px';
  canvas.style.opacity = '0';
  canvas.style.pointerEvents = 'none';
  document.body.appendChild(canvas);
}

/** Records the film with MediaRecorder, mixing the card's own soundtrack in. */
export async function renderCardVideo(
  payload: SharePayload,
  options: { music?: boolean; onProgress?: (progress: FilmProgress) => void } = {},
): Promise<VideoResult> {
  const support = filmSupport();
  const wantsMusic = options.music !== false && payload.st !== 'none';
  if (!support.ok && !canEncodeMp4()) throw new Error('recording-unsupported');

  options.onProgress?.({ stage: 'prepare', value: 0 });
  await loadFilmFonts();
  await primeMoments(payload.k);

  const photo = await loadBackgroundImage(payload.bg);
  const scenePhoto = await loadSceneImage(payload.sc);
  const film = createFilm(payload, {
    width: FILM.width,
    height: FILM.height,
    timeline: 'video',
    twinkle: true,
    photo,
    scene: payload.sc,
    scenePhoto,
  });

  let soundtrack: AudioBuffer | null = null;
  if (wantsMusic) {
    try {
      const { renderSoundtrack } = await import('./music-film');
      soundtrack = await renderSoundtrack(payload.st, film.duration + 0.3, 48000);
    } catch {
      soundtrack = null;
    }
  }

  /* Preferred path: frame-by-frame H.264 through WebCodecs, muxed by hand. It is
     faster than real time and the audio, when the browser can encode AAC, is the
     codec every platform accepts. */
  let silentMp4: VideoResult | null = null;
  if (canEncodeMp4()) {
    try {
      const encoded = await encodeFilmMp4(film, soundtrack, (value) =>
        options.onProgress?.({ stage: 'record', value }),
      );
      const result: VideoResult = {
        blob: new Blob([encoded.bytes as unknown as BlobPart], { type: 'video/mp4' }),
        extension: 'mp4',
        mime: 'video/mp4',
        seconds: film.duration,
        hasAudio: encoded.hasAudio,
        audioCodec: encoded.audioCodec,
      };
      /* If the card has music but this browser could not encode a soundtrack and
         a realtime recorder might (Safari records AAC), try that first. */
      if (!wantsMusic || encoded.hasAudio || !support.ok) {
        film.dispose();
        options.onProgress?.({ stage: 'done', value: 1 });
        return result;
      }
      silentMp4 = result;
    } catch {
      /* fall back to the realtime recorder below */
    }
  }

  if (!support.ok) {
    if (silentMp4) {
      film.dispose();
      options.onProgress?.({ stage: 'done', value: 1 });
      return silentMp4;
    }
    throw new Error('recording-unsupported');
  }
  /* Realtime recording is the fallback: it can carry audio on browsers whose
     WebCodecs encoders cannot (Safari records AAC this way). */
  try {
    mountCanvas(film.canvas);
    film.draw(0);

    const stream = film.canvas.captureStream(30);
    const mime = support.reason;

    let audio: { ctx: AudioContext; source: AudioBufferSourceNode; destination: MediaStreamAudioDestinationNode } | null = null;

    if (wantsMusic) {
      try {
        const { renderSoundtrack } = await import('./music-film');
        const buffer = await renderSoundtrack(payload.st, film.duration + 0.4);
        if (buffer) {
          const AudioCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (AudioCtor) {
            const audioCtx = new AudioCtor();
            const destination = audioCtx.createMediaStreamDestination();
            const source = audioCtx.createBufferSource();
            source.buffer = buffer;
            source.loop = true;
            source.connect(destination);
            source.start();
            if (audioCtx.state === 'suspended') await audioCtx.resume();
            for (const track of destination.stream.getAudioTracks()) stream.addTrack(track);
            audio = { ctx: audioCtx, source, destination };
          }
        }
      } catch {
        /* music is optional: a silent film is still a film */
      }
    }

    const recorder = startRecorder(stream);
    const chunks: Blob[] = [];
    recorder.addEventListener('dataavailable', (event) => {
      if (event.data.size) chunks.push(event.data);
    });

    const stopped = new Promise<void>((resolve) => {
      recorder.addEventListener('stop', () => resolve(), { once: true });
    });

    recorder.start(200);
    const startedAt = performance.now();

    await new Promise<void>((resolve) => {
      const tick = () => {
        const elapsed = (performance.now() - startedAt) / 1000;
        if (elapsed >= film.duration) {
          film.draw(film.duration);
          resolve();
          return;
        }
        film.draw(elapsed);
        options.onProgress?.({ stage: 'record', value: Math.min(0.99, elapsed / film.duration) });
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });

    // Let the last frame land in the encoder before closing the file.
    await new Promise((resolve) => window.setTimeout(resolve, 260));
    recorder.stop();
    await stopped;

    stream.getTracks().forEach((track) => track.stop());
    if (audio) {
      try {
        audio.source.stop();
        audio.source.disconnect();
        await audio.ctx.close();
      } catch {
        /* already stopped */
      }
    }
    film.dispose();

    const type = recorder.mimeType || mime;
    const blob = new Blob(chunks, { type });
    const extension: 'mp4' | 'webm' = type.includes('mp4') ? 'mp4' : 'webm';
    options.onProgress?.({ stage: 'done', value: 1 });

    return {
      blob,
      extension,
      mime: type,
      seconds: film.duration,
      hasAudio: Boolean(audio) && blob.size > 0,
      audioCodec: audio ? 'opus' : null,
    };
  } catch (error) {
    film.dispose();
    if (silentMp4) {
      options.onProgress?.({ stage: 'done', value: 1 });
      return silentMp4;
    }
    throw error;
  }
}

/** Renders the same fold as an animated GIF, quantised to one shared palette. */
export async function renderCardGif(
  payload: SharePayload,
  options: { onProgress?: (progress: FilmProgress) => void } = {},
): Promise<Blob> {
  options.onProgress?.({ stage: 'prepare', value: 0 });
  await loadFilmFonts();
  await primeMoments(payload.k);

  const photo = await loadBackgroundImage(payload.bg);
  const scenePhoto = await loadSceneImage(payload.sc);
  const film = createFilm(payload, {
    width: FILM.gifWidth,
    height: FILM.gifHeight,
    timeline: 'gif',
    twinkle: false,
    photo,
    scene: payload.sc,
    scenePhoto,
  });
  const ctx = film.canvas.getContext('2d');
  if (!ctx) throw new Error('canvas-unavailable');

  const fps = FILM.gifFps;
  const frameCount = Math.max(2, Math.round(film.duration * fps));
  const delay = 100 / fps;

  // A few key frames are enough to choose a palette that suits the whole film.
  const keyTimes = [0, film.duration * 0.3, film.duration * 0.55, film.duration * 0.72, film.duration * 0.95];
  const samples: number[] = [];
  for (const time of keyTimes) {
    film.draw(time);
    const data = ctx.getImageData(0, 0, film.width, film.height).data;
    for (let i = 0; i < data.length; i += 4 * 37) {
      samples.push(data[i], data[i + 1], data[i + 2]);
    }
  }
  const palette = buildPalette(samples, 255);
  const encoder = new GifEncoder(film.width, film.height, palette, { delay, delta: true });

  for (let frame = 0; frame < frameCount; frame += 1) {
    film.draw(frame / fps);
    encoder.addFrame(ctx.getImageData(0, 0, film.width, film.height).data);
    options.onProgress?.({ stage: 'gif', value: (frame + 1) / frameCount });
    if (frame % 3 === 0) await new Promise((resolve) => window.setTimeout(resolve, 0));
  }

  film.dispose();
  const blob = encoder.finish();
  options.onProgress?.({ stage: 'done', value: 1 });
  return blob;
}

/** A single frame, used for the static "poster" fallback. */
export function renderFilmPoster(payload: SharePayload, at = 0): string {
  const film = createFilm(payload, {
    width: FILM.width,
    height: FILM.height,
    timeline: 'video',
    twinkle: false,
    scene: payload.sc,
  });
  film.draw(at);
  return film.canvas.toDataURL('image/png');
}
