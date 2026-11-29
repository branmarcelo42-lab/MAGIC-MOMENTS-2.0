import QRCode from 'qrcode';
import { themeOf } from '../data/themes';
import { translate, type TKey } from '../i18n/translations';
import { loadBackgroundImage, paintBackgroundPhoto, veilRamp } from './background';
import { loadSceneImage, paintScene } from './scene';
import { momentList } from '../data/moments';
import { drawMoment, primeMoments } from './moment-paint';
import type { SharePayload } from '../types';

export type ImageFormat = 'card' | 'feed' | 'story';

const SIZES: Record<ImageFormat, { w: number; h: number }> = {
  card: { w: 1080, h: 1500 },
  feed: { w: 1080, h: 1080 },
  story: { w: 1080, h: 1920 },
};

function seeded(seed: number): () => number {
  let value = seed % 2147483647;
  if (value <= 0) value += 2147483646;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const attempt = line ? `${line} ${word}` : word;
    if (ctx.measureText(attempt).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = attempt;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  minSize: number,
  family: string,
  weight = '600',
): number {
  let size = startSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) return size;
    size -= 4;
  }
  return minSize;
}

function drawPattern(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pattern: string,
  accent: string,
  soft: string,
): void {
  const rand = seeded(1337);
  ctx.save();
  ctx.globalAlpha = 0.5;
  const count = pattern === 'stars' || pattern === 'flakes' ? 90 : 42;
  for (let i = 0; i < count; i += 1) {
    const x = rand() * width;
    const y = rand() * height;
    const size = 2 + rand() * (pattern === 'stars' ? 5 : 8);
    ctx.fillStyle = rand() > 0.55 ? accent : soft;
    ctx.globalAlpha = 0.14 + rand() * 0.3;
    if (pattern === 'petals' || pattern === 'bloom') {
      ctx.beginPath();
      ctx.ellipse(x, y, size * 1.6, size * 0.7, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    } else if (pattern === 'leaves') {
      ctx.beginPath();
      ctx.ellipse(x, y, size * 1.8, size * 0.55, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(x, y, size * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawSparkle(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - size, y);
  ctx.lineTo(x + size, y);
  ctx.moveTo(x, y - size);
  ctx.lineTo(x, y + size);
  ctx.stroke();
  ctx.restore();
}

export async function renderCardImage(payload: SharePayload, format: ImageFormat): Promise<Blob> {
  await primeMoments(payload.k);
  const { w, h } = SIZES[format];
  const theme = themeOf(payload.t);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  try {
    await document.fonts.ready;
  } catch {
    /* fonts are optional for the export */
  }

  const serif = "'Cormorant Garamond', Georgia, 'Times New Roman', serif";
  const sans = "'Nunito', 'Segoe UI', system-ui, -apple-system, sans-serif";

  if (payload.sc) {
    /* The room the sender chose, painted behind the poster exactly as the card
       page paints it. Without a scene the original theme backdrop is kept. */
    paintScene(ctx, w, h, payload.sc, await loadSceneImage(payload.sc));
    const ramp = veilRamp(payload.t, 0.62);
    const veil = ctx.createRadialGradient(w / 2, h * 0.44, 0, w / 2, h * 0.44, Math.max(w, h) * 0.72);
    veil.addColorStop(0, ramp.colors[0]);
    veil.addColorStop(0.54, ramp.colors[1]);
    veil.addColorStop(1, ramp.colors[2]);
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, w, h);
  } else {
    const gradient = ctx.createLinearGradient(0, 0, w * 0.45, h);
    gradient.addColorStop(0, theme.bg[0]);
    gradient.addColorStop(0.55, theme.bg[1]);
    gradient.addColorStop(1, theme.bg[2]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(w * 0.72, h * 0.16, 20, w * 0.72, h * 0.16, w * 0.9);
    glow.addColorStop(0, theme.accentSoft);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  }

  const photo = await loadBackgroundImage(payload.bg);
  if (photo && payload.bg) {
    paintBackgroundPhoto(ctx, w, h, photo, payload.bg);
    const ramp = veilRamp(payload.t, payload.bg.veil);
    const veil = ctx.createRadialGradient(w / 2, h * 0.44, 0, w / 2, h * 0.44, Math.max(w, h) * 0.72);
    veil.addColorStop(0, ramp.colors[0]);
    veil.addColorStop(0.54, ramp.colors[1]);
    veil.addColorStop(1, ramp.colors[2]);
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, w, h);
  }

  drawPattern(ctx, w, h, theme.pattern, theme.accent, theme.soft);

  const pad = Math.round(w * 0.085);
  const innerW = w - pad * 2;

  // Frame
  ctx.strokeStyle = theme.accent;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2;
  const frameInset = pad * 0.55;
  const radius = 28;
  ctx.beginPath();
  ctx.roundRect(frameInset, frameInset, w - frameInset * 2, h - frameInset * 2, radius);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const occasionLabel = translate(payload.l, `create.occasion.${payload.o}` as TKey).toUpperCase();
  ctx.fillStyle = theme.accent;
  ctx.font = `700 ${Math.round(w * 0.026)}px ${sans}`;
  ctx.textAlign = 'center';
  ctx.fillText(occasionLabel, w / 2, h * 0.145);

  drawSparkle(ctx, w / 2, h * 0.185, 14, theme.accent);

  const nameSize =
    format === 'story'
      ? 92
      : fitFont(ctx, payload.r || '—', innerW, 96, 46, serif, '600');
  ctx.fillStyle = theme.ink;
  ctx.font = `600 ${nameSize}px ${serif}`;
  ctx.textAlign = 'center';
  ctx.fillText(payload.r || '—', w / 2, h * 0.29);

  // Divider
  ctx.strokeStyle = theme.accent;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 70, h * 0.325);
  ctx.lineTo(w / 2 + 70, h * 0.325);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const bodySize = format === 'story' ? 42 : format === 'feed' ? 34 : 38;
  ctx.fillStyle = theme.soft;
  ctx.font = `400 ${bodySize}px ${serif}`;
  const maxBodyWidth = innerW * 0.86;
  const clipped =
    format === 'feed' && payload.m.length > 260 ? `${payload.m.slice(0, 250).trimEnd()}…` : payload.m;
  const lines = wrap(ctx, clipped, maxBodyWidth);
  const maxLines = format === 'story' ? 16 : format === 'feed' ? 7 : 12;
  const shown = lines.slice(0, maxLines);
  if (lines.length > maxLines) shown[shown.length - 1] = `${shown[shown.length - 1].replace(/…$/, '')}…`;
  const lineHeight = bodySize * 1.45;
  let y = h * 0.4;
  for (const line of shown) {
    ctx.fillText(line, w / 2, y);
    y += lineHeight;
  }

  if (payload.s) {
    ctx.fillStyle = theme.accent;
    ctx.font = `600 ${Math.round(w * 0.031)}px ${sans}`;
    ctx.fillText(`— ${payload.s}`, w / 2, Math.min(h * 0.74, y + 34));
  }

  // Stickers
  if (payload.k.length) {
    const keys = momentList(payload.k);
    const size = Math.round(w * 0.062);
    const gap = size * 1.36;
    const totalW = keys.length * gap;
    const startX = w / 2 - totalW / 2 + gap / 2;
    const sy = format === 'story' ? h * 0.72 : h * 0.785;
    keys.forEach((sticker, index) => {
      drawMoment(ctx, sticker, startX + index * gap, sy, size);
    });
  }

  // Footer
  const footerY = h - pad * 0.72;
  ctx.strokeStyle = theme.accent;
  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, footerY - 74);
  ctx.lineTo(w - pad, footerY - 74);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.fillStyle = theme.accent;
  ctx.font = `700 ${Math.round(w * 0.022)}px ${sans}`;
  ctx.fillText('MAGIC MOMENTS', w / 2, footerY - 28);
  ctx.fillStyle = theme.soft;
  ctx.globalAlpha = 0.85;
  ctx.font = `400 ${Math.round(w * 0.019)}px ${sans}`;
  ctx.fillText(translate(payload.l, 'app.tagline'), w / 2, footerY);
  ctx.globalAlpha = 1;

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Export failed'));
    }, 'image/png');
  });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function safeFileName(name: string): string {
  return (
    name
      .normalize('NFKD')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .toLowerCase()
      .slice(0, 40) || 'card'
  );
}

export async function qrDataUrl(text: string, size = 512): Promise<string> {
  return QRCode.toDataURL(text, {
    width: size,
    margin: 1,
    errorCorrectionLevel: 'L',
    color: { dark: '#150B30', light: '#FFF6E9' },
  });
}
