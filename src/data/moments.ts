/**
 * MAGIC MOMENTS — the house illustration set.
 *
 * Every pictograph the product used to borrow from the system emoji font is
 * drawn here instead, in one material: soft matte clay, pastel and warm, lit
 * from the upper left, with a gentle specular sheen, a soft ambient under-shadow
 * and no chrome, foil, rainbow or neon anywhere.
 *
 * The artwork is kept as plain shape data (not React elements) so the very same
 * drawing can be rasterised for the PNG/GIF/MP4 exporters. What is on the card
 * in the browser is exactly what lands in the downloaded file.
 */

export type MomentName =
  | 'heart'
  | 'hearts'
  | 'crown'
  | 'star'
  | 'sparkle'
  | 'twinkle'
  | 'moon'
  | 'gift'
  | 'balloon'
  | 'confetti'
  | 'cake'
  | 'flower'
  | 'rose'
  | 'blossom'
  | 'bouquet'
  | 'sunflower'
  | 'butterfly'
  | 'dove'
  | 'clover'
  | 'coffee'
  | 'note'
  | 'bear'
  | 'snowflake'
  | 'ring'
  | 'sprig'
  | 'hands'
  | 'faceJoy'
  | 'faceWow'
  | 'faceLaugh'
  | 'letter'
  | 'globe'
  | 'book'
  | 'mic'
  | 'image'
  | 'camera'
  | 'upload'
  | 'chat'
  | 'palette'
  | 'mountain'
  | 'bin'
  | 'tree';

export type MomentShape =
  | { t: 'path'; d: string; fill?: string; stroke?: string; w?: number; o?: number; blur?: boolean }
  | { t: 'circle'; cx: number; cy: number; r: number; fill?: string; stroke?: string; w?: number; o?: number; blur?: boolean }
  | { t: 'ellipse'; cx: number; cy: number; rx: number; ry: number; rot?: number; fill?: string; stroke?: string; w?: number; o?: number; blur?: boolean }
  | { t: 'g'; rot?: number; tr?: [number, number]; sc?: number; o?: number; s: MomentShape[] };

interface Stop {
  light: string;
  mid: string;
  deep: string;
}

/** One lighting model for the whole set: soft highlight up-left, shaded base. */
export const MOMENT_PALETTE: Record<string, Stop> = {
  rose: { light: '#FFD2DC', mid: '#F58DA2', deep: '#D75F7C' },
  blush: { light: '#FFE6EE', mid: '#F7B3C9', deep: '#DC8AA6' },
  gold: { light: '#FFEDC9', mid: '#F6C375', deep: '#D89A46' },
  cream: { light: '#FFFDF6', mid: '#FFEED7', deep: '#EAD0B2' },
  lilac: { light: '#EBE2FF', mid: '#C5B0F7', deep: '#9B84D7' },
  mint: { light: '#DFF5E7', mid: '#AADCC0', deep: '#7EB897' },
  sky: { light: '#E2F1FF', mid: '#AFD1F2', deep: '#82A8D1' },
  peach: { light: '#FFE6D4', mid: '#F8B996', deep: '#DB8F66' },
  cocoa: { light: '#C9A48A', mid: '#A57A5E', deep: '#7F5A44' },
  moss: { light: '#CFE7C6', mid: '#9CC98A', deep: '#74A263' },
  sky2: { light: '#DCEBFF', mid: '#A9C6E8', deep: '#7E9EC2' },
  white: { light: '#FFFFFF', mid: '#FCF4EA', deep: '#E4D3C4' },
};

export const MOMENT_INK = '#5B3A45';

export const MOMENT_GRADIENT_KEYS = Object.keys(MOMENT_PALETTE);

const HEART =
  'M32 53.5c-1.3 0-2.5-.4-3.5-1.3C18.4 43.4 9 35.3 9 25.6 9 18.2 14.7 12.6 21.9 12.6c3.9 0 7.4 1.7 9.9 4.6 2.5-2.9 6-4.6 9.9-4.6C49 12.6 55 18.2 55 25.6c0 9.7-9.4 17.8-19.5 26.6-1 .9-2.2 1.3-3.5 1.3Z';

/** Contact shadow on the card paper. */
const shadow = (cx = 32, cy = 55, rx = 15, ry = 3.6): MomentShape => ({
  t: 'ellipse',
  cx,
  cy,
  rx,
  ry,
  fill: '#4C2B3A',
  o: 0.16,
  blur: true,
});

/** The soft plastic sheen every object shares. */
const gloss = (cx: number, cy: number, rx: number, ry: number, rot = -28, o = 0.55): MomentShape => ({
  t: 'ellipse',
  cx,
  cy,
  rx,
  ry,
  rot,
  fill: '#FFFFFF',
  o,
  blur: true,
});

const dot = (cx: number, cy: number, r: number, fill: string = MOMENT_INK, o = 0.8): MomentShape => ({
  t: 'circle',
  cx,
  cy,
  r,
  fill,
  o,
});

const sealed = (rot: number, sc: number, fill: string, tr?: [number, number]): MomentShape => ({
  t: 'g',
  rot,
  sc,
  tr,
  s: [{ t: 'path', d: HEART, fill }],
});

export const MOMENTS: Record<MomentName, MomentShape[]> = {
  heart: [
    shadow(),
    { t: 'path', d: HEART, fill: 'g:rose' },
    gloss(23, 23, 7.4, 4.6, -34, 0.6),
    dot(44, 21, 2.1, '#FFFDF8', 0.8),
  ],
  hearts: [
    shadow(34, 56, 14, 3.2),
    sealed(-12, 0.62, 'g:blush', [-9, -4]),
    sealed(6, 0.86, 'g:rose', [4, 3]),
    gloss(26, 27, 6.4, 4, -34, 0.55),
    dot(45, 25, 2, '#FFFDF8', 0.75),
  ],
  crown: [
    shadow(32, 54, 15, 3.2),
    {
      t: 'path',
      d: 'M13 45.5 9.6 21.2c-.2-1.6 1.7-2.4 2.7-1.2l9.4 8.4L31 12.6c.9-1.6 3.2-1.6 4.1 0l9.2 15.8 9.4-8.4c1-1.2 2.9-.4 2.7 1.2L52.9 45.5Z',
      fill: 'g:gold',
    },
    { t: 'path', d: 'M13.6 41.5h36.8a3.4 3.4 0 0 1 0 6.8H13.6a3.4 3.4 0 0 1 0-6.8Z', fill: 'g:cream' },
    { t: 'circle', cx: 9.4, cy: 19.4, r: 4.1, fill: 'g:cream' },
    { t: 'circle', cx: 32, cy: 10.4, r: 4.6, fill: 'g:cream' },
    { t: 'circle', cx: 54.6, cy: 19.4, r: 4.1, fill: 'g:cream' },
    dot(25, 45, 1.9, 'g:rose', 0.9),
    dot(32, 45, 1.9, 'g:blush', 0.9),
    dot(39, 45, 1.9, 'g:rose', 0.9),
    gloss(22, 30, 5.4, 3.2, -40, 0.5),
  ],
  star: [
    shadow(32, 56, 13, 3),
    {
      t: 'path',
      d: 'M32 7.2c1.7 0 3.2 1 3.9 2.6l4.8 10 10.9 1.6c3.6.5 5 5 2.4 7.5l-7.9 7.7 1.9 10.9c.6 3.6-3.2 6.3-6.4 4.6L32 46.4l-9.6 5.7c-3.2 1.7-7-1-6.4-4.6l1.9-10.9-7.9-7.7c-2.6-2.5-1.2-7 2.4-7.5l10.9-1.6 4.8-10c.7-1.6 2.2-2.6 3.9-2.6Z',
      fill: 'g:gold',
    },
    gloss(23, 22, 6.4, 4.2, -38, 0.6),
    dot(41, 19, 1.8, '#FFFDF8', 0.75),
  ],
  sparkle: [
    { t: 'path', d: 'M32 6.5c2.2 9.4 7.1 14.3 16.5 16.5-9.4 2.2-14.3 7.1-16.5 16.5-2.2-9.4-7.1-14.3-16.5-16.5 9.4-2.2 14.3-7.1 16.5-16.5Z', fill: 'g:gold' },
    gloss(28, 20, 3.6, 2.4, -40, 0.65),
    { t: 'path', d: 'M46 38c1.1 4.7 3.5 7.1 8.2 8.2-4.7 1.1-7.1 3.5-8.2 8.2-1.1-4.7-3.5-7.1-8.2-8.2 4.7-1.1 7.1-3.5 8.2-8.2Z', fill: 'g:cream' },
    { t: 'path', d: 'M14 40c.8 3.4 2.5 5.1 5.9 5.9-3.4.8-5.1 2.5-5.9 5.9-.8-3.4-2.5-5.1-5.9-5.9 3.4-.8 5.1-2.5 5.9-5.9Z', fill: 'g:blush' },
  ],
  twinkle: [
    { t: 'path', d: 'M34 8c1.9 7.7 5.8 11.6 13.5 13.5C39.8 23.4 35.9 27.3 34 35c-1.9-7.7-5.8-11.6-13.5-13.5C28.2 19.6 32.1 15.7 34 8Z', fill: 'g:gold' },
    gloss(30, 17, 3, 2, -40, 0.6),
    dot(49, 33, 2.6, 'g:blush', 0.95),
    dot(41, 45, 2, 'g:blush', 0.8),
    dot(30, 52, 1.5, 'g:blush', 0.6),
    { t: 'circle', cx: 16, cy: 44, r: 3.4, fill: 'g:cream' },
  ],
  moon: [
    { t: 'path', d: 'M41.5 8.2A24 24 0 1 0 53.4 47 19.4 19.4 0 0 1 41.5 8.2Z', fill: 'g:cream' },
    gloss(28, 20, 5.6, 3.4, -50, 0.6),
    { t: 'ellipse', cx: 34, cy: 33, rx: 4.2, ry: 3.2, rot: -20, fill: '#F0D6B8', o: 0.7 },
    { t: 'ellipse', cx: 26, cy: 44, rx: 3, ry: 2.2, rot: -20, fill: '#F0D6B8', o: 0.6 },
    { t: 'path', d: 'M48 34l1.5 4 4 1.5-4 1.5L48 45l-1.5-4-4-1.5 4-1.5Z', fill: 'g:gold' },
  ],
  gift: [
    shadow(32, 56, 16, 3.4),
    { t: 'path', d: 'M15 27h34v22.5a4.5 4.5 0 0 1-4.5 4.5h-25A4.5 4.5 0 0 1 15 49.5Z', fill: 'g:lilac' },
    { t: 'path', d: 'M10.6 20.4h42.8a3.6 3.6 0 0 1 3.6 3.6v3.4a2.6 2.6 0 0 1-2.6 2.6H9.6A2.6 2.6 0 0 1 7 27.4V24a3.6 3.6 0 0 1 3.6-3.6Z', fill: 'g:sky2' },
    { t: 'path', d: 'M28.6 20.4h6.8v33.6h-6.8Z', fill: 'g:cream' },
    { t: 'ellipse', cx: 25.4, cy: 15.2, rx: 6.4, ry: 4.6, rot: -18, fill: 'g:cream' },
    { t: 'ellipse', cx: 38.6, cy: 15.2, rx: 6.4, ry: 4.6, rot: 18, fill: 'g:cream' },
    { t: 'circle', cx: 32, cy: 16.4, r: 3.2, fill: 'g:gold' },
    gloss(22, 33, 4.4, 6.4, -20, 0.4),
    dot(45, 44, 2.2, '#FFFFFF', 0.35),
  ],
  balloon: [
    { t: 'path', d: 'M32 47.5c-.6 4.4 2.4 5 1 9.6', fill: 'none', stroke: '#C9A48A', w: 1.6, o: 0.9 },
    { t: 'ellipse', cx: 32, cy: 27, rx: 16, ry: 19, fill: 'g:rose' },
    { t: 'path', d: 'M32 45.4l-3.4 4.6h6.8Z', fill: 'g:blush' },
    gloss(25, 18, 5.4, 7.4, -22, 0.6),
    dot(41, 34, 2, '#FFFFFF', 0.4),
  ],
  confetti: [
    shadow(29, 55, 15, 3.2),
    { t: 'path', d: 'M8.6 55.4 17.6 27.4l19 17.6Z', fill: 'g:peach' },
    { t: 'path', d: 'M13 47.6 17.6 34.4l5.4 5Z', fill: '#EAD0B2', o: 0.5 },
    gloss(18, 43, 3.2, 5.4, 30, 0.4),
    { t: 'path', d: 'M38 25c3.6-3.4 4.4-8.6 2-12.6', fill: 'none', stroke: '#AADCC0', w: 3 },
    { t: 'path', d: 'M43 26c4.4-1.6 6.6-5.4 6.4-9.4', fill: 'none', stroke: '#C5B0F7', w: 2.6 },
    { t: 'circle', cx: 43.4, cy: 9.6, r: 3.2, fill: 'g:gold' },
    { t: 'circle', cx: 53, cy: 20.6, r: 2.6, fill: 'g:blush' },
    { t: 'circle', cx: 33.6, cy: 11, r: 2.2, fill: 'g:lilac' },
    { t: 'g', rot: 32, tr: [12, 2], s: [{ t: 'path', d: 'M44 31h8.6a1.6 1.6 0 0 1 1.6 1.6v1.8a1.6 1.6 0 0 1-1.6 1.6H44Z', fill: 'g:mint' }] },
    { t: 'g', rot: -24, tr: [4, 10], s: [{ t: 'path', d: 'M46 44h6.4a1.4 1.4 0 0 1 1.4 1.4v1.4a1.4 1.4 0 0 1-1.4 1.4H46Z', fill: 'g:sky' }] },
    { t: 'circle', cx: 27.4, cy: 8.4, r: 2, fill: 'g:mint' },
    { t: 'circle', cx: 50, cy: 34, r: 1.8, fill: 'g:gold' },
  ],
  cake: [
    shadow(32, 56, 17, 3.4),
    { t: 'path', d: 'M13 35h38v14.5a4.5 4.5 0 0 1-4.5 4.5h-29A4.5 4.5 0 0 1 13 49.5Z', fill: 'g:cream' },
    { t: 'path', d: 'M13 35c0-3 2.4-5.4 5.4-5.4h27.2c3 0 5.4 2.4 5.4 5.4 0 2.6-2.2 4-5 4-2.6 0-3.8-2-6.4-2s-3.8 2-6.4 2-3.8-2-6.4-2-3.8 2-6.4 2c-2.6 0-3.8-2-6.4-2-1.6 0-2.4.8-2.4.8Z', fill: 'g:blush' },
    { t: 'g', rot: 0, s: [{ t: 'path', d: 'M30.8 20h2.4v10h-2.4Z', fill: 'g:mint' }] },
    { t: 'path', d: 'M32 8.6c2.4 2.8 3.6 4.6 3.6 6.8 0 2-1.6 3.6-3.6 3.6s-3.6-1.6-3.6-3.6c0-2.2 1.2-4 3.6-6.8Z', fill: 'g:gold' },
    dot(20, 44, 2, 'g:blush', 0.9),
    dot(32, 47, 2, 'g:mint', 0.9),
    dot(43, 44, 2, 'g:gold', 0.9),
    gloss(20, 39, 4.4, 2.4, -20, 0.45),
  ],
  flower: [
    { t: 'g', s: [0, 72, 144, 216, 288].map((deg) => ({
      t: 'g' as const,
      rot: deg,
      s: [{ t: 'ellipse' as const, cx: 32, cy: 16, rx: 7.4, ry: 10, fill: 'g:blush' }],
    })) },
    { t: 'circle', cx: 32, cy: 32, r: 8.4, fill: 'g:gold' },
    gloss(29, 28, 3, 2, -30, 0.6),
    dot(35, 35, 1.4, '#D89A46', 0.5),
    dot(29, 36, 1.2, '#D89A46', 0.4),
  ],
  rose: [
    { t: 'circle', cx: 32, cy: 29, r: 17, fill: 'g:rose' },
    {
      t: 'path',
      d: 'M32 29c0-4 3-6.6 6.6-5.4 3.8 1.2 4.6 6.6.4 9-5.6 3.2-12.4-1-12-7.6.4-6.4 8-9.8 13.4-6.4',
      fill: 'none',
      stroke: '#FFF0F3',
      w: 2,
      o: 0.85,
    },
    { t: 'path', d: 'M32 45c1.6 5 6 7.4 11 7.6-1.4-4.6-5.4-7.4-11-7.6Z', fill: 'g:moss' },
    { t: 'path', d: 'M32 45c-1.6 5-6 7.4-11 7.6 1.4-4.6 5.4-7.4 11-7.6Z', fill: 'g:mint' },
    gloss(24, 20, 6.4, 4, -34, 0.5),
  ],
  blossom: [
    { t: 'g', s: [0, 72, 144, 216, 288].map((deg) => ({
      t: 'g' as const,
      rot: deg,
      s: [{ t: 'circle' as const, cx: 32, cy: 17, r: 9.2, fill: 'g:blush' }],
    })) },
    { t: 'circle', cx: 32, cy: 32, r: 6.4, fill: 'g:cream' },
    dot(30, 31, 1.3, '#E2A7B8', 0.8),
    dot(35, 34, 1.1, '#E2A7B8', 0.7),
    dot(33, 28, 1, '#E2A7B8', 0.6),
  ],
  bouquet: [
    shadow(32, 56, 15, 3.2),
    { t: 'path', d: 'M22 33h20l-4 18.5a3 3 0 0 1-3 2.5h-6a3 3 0 0 1-3-2.5Z', fill: 'g:sky2' },
    { t: 'circle', cx: 24, cy: 22, r: 8.4, fill: 'g:rose' },
    { t: 'circle', cx: 40, cy: 21, r: 7.4, fill: 'g:blush' },
    { t: 'circle', cx: 32, cy: 14, r: 6.6, fill: 'g:gold' },
    { t: 'circle', cx: 32, cy: 26, r: 6.4, fill: 'g:cream' },
    { t: 'path', d: 'M24 30c-2-4-6-6-8-6 .6 3.6 3.4 6.6 8 6Z', fill: 'g:mint' },
    { t: 'path', d: 'M40 30c2-4 6-6 8-6-.6 3.6-3.4 6.6-8 6Z', fill: 'g:moss' },
    { t: 'path', d: 'M27 40h10v3H27Z', fill: 'g:cream' },
    gloss(22, 18, 4.4, 3, -30, 0.5),
  ],
  sunflower: [
    { t: 'g', s: [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => ({
      t: 'g' as const,
      rot: deg,
      s: [{ t: 'ellipse' as const, cx: 32, cy: 14, rx: 5, ry: 8.4, fill: 'g:gold' }],
    })) },
    { t: 'circle', cx: 32, cy: 32, r: 10, fill: 'g:cocoa' },
    dot(28, 29, 1.3, '#6B4A3A', 0.8),
    dot(35, 31, 1.2, '#6B4A3A', 0.7),
    dot(31, 36, 1.1, '#6B4A3A', 0.6),
    gloss(28, 27, 3.4, 2.2, -30, 0.35),
  ],
  butterfly: [
    { t: 'ellipse', cx: 21, cy: 23, rx: 11, ry: 8.6, rot: -24, fill: 'g:lilac' },
    { t: 'ellipse', cx: 43, cy: 23, rx: 11, ry: 8.6, rot: 24, fill: 'g:lilac' },
    { t: 'ellipse', cx: 23, cy: 39, rx: 7.6, ry: 6.4, rot: 18, fill: 'g:blush' },
    { t: 'ellipse', cx: 41, cy: 39, rx: 7.6, ry: 6.4, rot: -18, fill: 'g:blush' },
    { t: 'path', d: 'M29 22h6v22h-6Z', fill: 'g:cream' },
    { t: 'path', d: 'M32 20c-2-3-4-4.4-6.4-4.6M32 20c2-3 4-4.4 6.4-4.6', fill: 'none', stroke: '#A57A5E', w: 1.8, o: 0.85 },
    dot(31, 17, 1.8, '#5B3A45', 0.9),
    { t: 'circle', cx: 21, cy: 22, r: 3.4, fill: '#FFFFFF', o: 0.5 },
    { t: 'circle', cx: 43, cy: 22, r: 3.4, fill: '#FFFFFF', o: 0.5 },
  ],
  dove: [
    { t: 'path', d: 'M8 34c4.4-2.2 8.4-1.6 11.4 1.4l-3 9c-4.4.4-8.4-3.6-8.4-10.4Z', fill: 'g:sky2' },
    { t: 'path', d: 'M16 40.4c-2.4-7.4 1.6-14.4 9-17.4 4.6-1.8 9-1.4 12.4 1.4 2.4 2 3.4 5 2.8 8.2-1 5.4-6 9.4-12.4 9.4Z', fill: 'g:sky' },
    { t: 'circle', cx: 43, cy: 21.6, r: 7.6, fill: 'g:sky' },
    { t: 'path', d: 'M49.6 19.8 56 22.4l-6.4 2.6Z', fill: 'g:gold' },
    dot(45, 20, 1.5, '#5B3A45', 0.9),
    { t: 'path', d: 'M20 38.4c1-5.8 5-9.8 10.6-11.2 3.4-.8 6 .8 6.4 3.8.4 3.4-2.6 6.4-7.4 7.4-3.4.6-6.6.4-9.6 0Z', fill: 'g:white' },
    { t: 'path', d: 'M24 44c-2 2.6-2 5.4 0 7.6', fill: 'none', stroke: '#C9A48A', w: 2, o: 0.5 },
    gloss(35, 16, 4, 2.6, -30, 0.55),
  ],
  clover: [
    { t: 'path', d: 'M32 34v18', fill: 'none', stroke: '#74A263', w: 3 },
    { t: 'circle', cx: 24, cy: 25, r: 9, fill: 'g:moss' },
    { t: 'circle', cx: 40, cy: 25, r: 9, fill: 'g:mint' },
    { t: 'circle', cx: 24, cy: 38, r: 8, fill: 'g:mint' },
    { t: 'circle', cx: 40, cy: 38, r: 8, fill: 'g:moss' },
    { t: 'circle', cx: 32, cy: 31, r: 3.4, fill: 'g:cream' },
    gloss(22, 20, 3.4, 2.2, -30, 0.45),
  ],
  coffee: [
    shadow(31, 55, 16, 3.4),
    { t: 'ellipse', cx: 31, cy: 50, rx: 17, ry: 4.4, fill: 'g:cream' },
    { t: 'path', d: 'M17 24h28v14a12 12 0 0 1-12 12h-4a12 12 0 0 1-12-12Z', fill: 'g:cream' },
    { t: 'path', d: 'M45 28h4.4a6.6 6.6 0 0 1 0 13.2H45Z', fill: 'none', stroke: '#EAD0B2', w: 4 },
    { t: 'ellipse', cx: 31, cy: 24, rx: 14, ry: 4.6, fill: 'g:cocoa' },
    { t: 'ellipse', cx: 31, cy: 23.4, rx: 10.6, ry: 3.2, fill: '#8B6349' },
    { t: 'path', d: 'M24 14c-2 2-2 3.6 0 5.6M31 11c-2 2-2 3.6 0 5.6M38 14c-2 2-2 3.6 0 5.6', fill: 'none', stroke: '#E4D3C4', w: 2.2, o: 0.9 },
    gloss(22, 30, 4, 5, -20, 0.4),
  ],
  note: [
    { t: 'path', d: 'M39 10.4c0-1.6 1.6-2.8 3.2-2.4l6 1.6c1.4.4 2.2 1.6 2.2 3v26.6a9.4 9.4 0 1 1-5-8.2V16.6l-6.4-1.8Z', fill: 'g:lilac' },
    { t: 'ellipse', cx: 40, cy: 44, rx: 9.4, ry: 7.4, rot: -16, fill: 'g:lilac' },
    { t: 'ellipse', cx: 22, cy: 36, rx: 8.4, ry: 6.6, rot: -16, fill: 'g:blush' },
    { t: 'path', d: 'M29.4 36V18.6c0-1.4 1.4-2.4 2.8-2l6.8 1.8v8.8l-6.8-1.8v10Z', fill: 'g:blush' },
    gloss(26, 26, 3.2, 6, -12, 0.4),
  ],
  bear: [
    shadow(32, 56, 15, 3.2),
    { t: 'circle', cx: 17.4, cy: 18.6, r: 7.6, fill: 'g:peach' },
    { t: 'circle', cx: 46.6, cy: 18.6, r: 7.6, fill: 'g:peach' },
    { t: 'circle', cx: 17.4, cy: 18.6, r: 3.6, fill: 'g:blush' },
    { t: 'circle', cx: 46.6, cy: 18.6, r: 3.6, fill: 'g:blush' },
    { t: 'circle', cx: 32, cy: 34, r: 19, fill: 'g:peach' },
    { t: 'ellipse', cx: 32, cy: 40, rx: 10, ry: 7.4, fill: 'g:cream' },
    { t: 'ellipse', cx: 32, cy: 36.4, rx: 3.4, ry: 2.6, fill: '#5B3A45', o: 0.9 },
    { t: 'path', d: 'M32 39v2.6M32 41.6c-.8 1.6-3.4 1.8-4-.2M32 41.6c.8 1.6 3.4 1.8 4-.2', fill: 'none', stroke: '#5B3A45', w: 1.5, o: 0.8 },
    dot(23.4, 30, 1.9, '#5B3A45', 0.9),
    dot(40.6, 30, 1.9, '#5B3A45', 0.9),
    gloss(24, 22, 5.4, 3.6, -34, 0.5),
    { t: 'circle', cx: 20, cy: 37, r: 2.6, fill: '#F7B3C9', o: 0.6 },
    { t: 'circle', cx: 44, cy: 37, r: 2.6, fill: '#F7B3C9', o: 0.6 },
  ],
  snowflake: [
    { t: 'g', s: [0, 60, 120].map((deg) => ({
      t: 'g' as const,
      rot: deg,
      s: [{ t: 'ellipse' as const, cx: 32, cy: 17.4, rx: 4.4, ry: 13.4, fill: 'g:sky' }],
    })) },
    { t: 'g', s: [0, 60, 120].map((deg) => ({
      t: 'g' as const,
      rot: deg,
      s: [
        { t: 'circle' as const, cx: 32, cy: 5.6, r: 2.4, fill: 'g:white' },
        { t: 'circle' as const, cx: 32, cy: 58.4, r: 2.4, fill: 'g:white' },
      ],
    })) },
    { t: 'circle', cx: 32, cy: 32, r: 7, fill: 'g:white' },
    { t: 'circle', cx: 32, cy: 32, r: 3.2, fill: '#FFFFFF', o: 0.9 },
    gloss(26, 26, 3.4, 2.2, -30, 0.55),
  ],
  ring: [
    { t: 'ellipse', cx: 32, cy: 38, rx: 14, ry: 13.4, fill: 'none', stroke: '#F6C375', w: 4.6 },
    { t: 'ellipse', cx: 32, cy: 38, rx: 14, ry: 13.4, fill: 'none', stroke: '#FFEDC9', w: 1.8, o: 0.7 },
    { t: 'path', d: 'M32 8l9.4 8.4L32 27l-9.4-10.6Z', fill: 'g:sky' },
    { t: 'path', d: 'M32 8l9.4 8.4-9.4 4-9.4-4Z', fill: '#E2F1FF', o: 0.95 },
    { t: 'path', d: 'M22.6 16.4h18.8', fill: 'none', stroke: '#F6C375', w: 3 },
    dot(28, 13, 1.5, '#FFFFFF', 0.9),
  ],
  sprig: [
    { t: 'path', d: 'M32 54c0-16 1-26 3-34', fill: 'none', stroke: '#74A263', w: 3 },
    { t: 'ellipse', cx: 24, cy: 26, rx: 8.4, ry: 5.6, rot: -34, fill: 'g:mint' },
    { t: 'ellipse', cx: 42, cy: 20, rx: 8.4, ry: 5.6, rot: 34, fill: 'g:moss' },
    { t: 'ellipse', cx: 23, cy: 40, rx: 7.6, ry: 5, rot: -28, fill: 'g:moss' },
    { t: 'ellipse', cx: 41, cy: 34, rx: 7, ry: 4.6, rot: 30, fill: 'g:mint' },
    gloss(21, 24, 3.4, 2, -34, 0.45),
  ],
  hands: [
    { t: 'path', d: 'M12.4 40.6c-2.4-2.4-3.6-5.4-3.4-8.4.2-2.6 2.6-4 4.8-2.8 2 1.2 3.2 3.6 3.8 6.2-2 .8-3.8 2.4-5.2 5Z', fill: 'g:peach' },
    { t: 'path', d: 'M51.6 40.6c2.4-2.4 3.6-5.4 3.4-8.4-.2-2.6-2.6-4-4.8-2.8-2 1.2-3.2 3.6-3.8 6.2 2 .8 3.8 2.4 5.2 5Z', fill: 'g:peach' },
    { t: 'path', d: 'M13.4 38.4c3.6-3.4 8.4-5.4 13.4-5.4h10.4c5 0 9.8 2 13.4 5.4-1.6 7-7.4 11.4-17.4 11.4S15 45.4 13.4 38.4Z', fill: 'g:peach' },
    { t: 'path', d: 'M21 40.6c1.6-1.2 3.2-1.8 5-2M43 40.6c-1.6-1.2-3.2-1.8-5-2', fill: 'none', stroke: '#DB8F66', w: 1.5, o: 0.55 },
    sealed(0, 0.46, 'g:rose', [0, -7]),
    gloss(24, 39, 4.4, 2.4, -18, 0.35),
  ],
  faceJoy: [
    { t: 'circle', cx: 32, cy: 31, r: 21, fill: 'g:peach' },
    gloss(24, 19, 6.4, 4, -30, 0.55),
    { t: 'path', d: 'M20.6 30c1.8-2.2 4.4-2.2 6.2 0M37.2 30c1.8-2.2 4.4-2.2 6.2 0', fill: 'none', stroke: '#5B3A45', w: 2.4 },
    { t: 'path', d: 'M27 38c2.4 3 7.6 3 10 0', fill: 'none', stroke: '#5B3A45', w: 2.4 },
    { t: 'ellipse', cx: 18.6, cy: 37.6, rx: 3.6, ry: 2.2, rot: -10, fill: '#F58DA2', o: 0.55 },
    { t: 'ellipse', cx: 45.4, cy: 37.6, rx: 3.6, ry: 2.2, rot: 10, fill: '#F58DA2', o: 0.55 },
    sealed(-16, 0.32, 'g:rose', [2, -22]),
  ],
  faceWow: [
    { t: 'circle', cx: 32, cy: 31, r: 21, fill: 'g:gold' },
    gloss(24, 19, 6.4, 4, -30, 0.55),
    { t: 'ellipse', cx: 24.4, cy: 27, rx: 4.2, ry: 4.8, fill: '#5B3A45' },
    { t: 'ellipse', cx: 39.6, cy: 27, rx: 4.2, ry: 4.8, fill: '#5B3A45' },
    dot(23, 25, 1.5, '#FFFFFF', 0.95),
    dot(38.2, 25, 1.5, '#FFFFFF', 0.95),
    { t: 'ellipse', cx: 32, cy: 41, rx: 4.6, ry: 5.6, fill: '#8B5A3C' },
    { t: 'ellipse', cx: 32, cy: 39.6, rx: 2.8, ry: 2, fill: '#A06C4A', o: 0.8 },
    { t: 'circle', cx: 17, cy: 37, r: 2.8, fill: '#F58DA2', o: 0.5 },
    { t: 'circle', cx: 47, cy: 37, r: 2.8, fill: '#F58DA2', o: 0.5 },
  ],
  faceLaugh: [
    { t: 'circle', cx: 32, cy: 31, r: 21, fill: 'g:gold' },
    gloss(24, 19, 6.4, 4, -30, 0.55),
    { t: 'path', d: 'M18.6 26c2.4-3.4 6.6-3.4 9 0M36.4 26c2.4-3.4 6.6-3.4 9 0', fill: 'none', stroke: '#5B3A45', w: 2.6 },
    { t: 'path', d: 'M21 35.4c0 6 4.8 9.6 11 9.6s11-3.6 11-9.6Z', fill: '#8B5A3C' },
    { t: 'path', d: 'M26.4 42.4c3.4 1.4 7.8 1.4 11.2 0', fill: 'none', stroke: '#F58DA2', w: 2.2 },
    { t: 'path', d: 'M49 30c2.6 2 3.4 4.6 2 7-1.4 2.4-4 2.6-4.6.4-.6-2.4.6-5 2.6-7.4Z', fill: 'g:sky' },
  ],
  letter: [
    shadow(32, 53, 16, 3.2),
    { t: 'path', d: 'M11 20h42a4 4 0 0 1 4 4v21a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4V24a4 4 0 0 1 4-4Z', fill: 'g:cream' },
    { t: 'path', d: 'M8.4 24.4 30.8 39a2.2 2.2 0 0 0 2.4 0L55.6 24.4', fill: 'none', stroke: '#EAD0B2', w: 2.4 },
    sealed(0, 0.42, 'g:rose', [0, 17]),
    gloss(20, 28, 4, 2.6, -20, 0.4),
  ],
  globe: [
    { t: 'circle', cx: 32, cy: 32, r: 21, fill: 'g:sky' },
    { t: 'ellipse', cx: 32, cy: 32, rx: 9.4, ry: 21, fill: 'none', stroke: '#E2F1FF', w: 2, o: 0.85 },
    { t: 'path', d: 'M11.6 26h40.8M11.6 38h40.8', fill: 'none', stroke: '#E2F1FF', w: 2, o: 0.85 },
    { t: 'path', d: 'M20 22c3.4-2 7-1 8.4 1.6 1.4 2.6-.6 5-3.6 5.4-3 .4-6.2-1.4-6.8-3.6-.4-1.4.4-2.6 2-3.4Z', fill: 'g:mint' },
    { t: 'path', d: 'M36 36c2.6-1.4 6-.6 7 1.4 1 2-1 4.4-3.6 4.8-2.6.4-5.4-1.4-5.6-3.4-.2-1.2.6-2.2 2.2-2.8Z', fill: 'g:mint' },
    gloss(24, 18, 6, 4, -32, 0.5),
  ],
  book: [
    shadow(32, 54, 17, 3.2),
    { t: 'path', d: 'M31 17.4C25 13.6 16.6 12.6 9.4 14.6v31c7.2-2 15.6-1 21.6 2.8ZM33 17.4c6-3.8 14.4-4.8 21.6-2.8v31c-7.2-2-15.6-1-21.6 2.8Z', fill: 'g:cream' },
    { t: 'path', d: 'M32 18.4v30', fill: 'none', stroke: '#EAD0B2', w: 2 },
    { t: 'path', d: 'M14.6 22.6c4-.8 8-.4 11.4 1M14.6 29c4-.8 8-.4 11.4 1M49.4 22.6c-4-.8-8-.4-11.4 1M49.4 29c-4-.8-8-.4-11.4 1', fill: 'none', stroke: '#E4D3C4', w: 1.8, o: 0.9 },
    { t: 'path', d: 'M40 15.4v12l4-2.6 4 2.6v-13Z', fill: 'g:rose' },
  ],
  mic: [
    { t: 'circle', cx: 32, cy: 24, r: 13.4, fill: 'g:lilac' },
    { t: 'path', d: 'M25 16c1.6-2 4-3 6.4-3M25.4 22h13.2M25.4 27h13.2', fill: 'none', stroke: '#EBE2FF', w: 2, o: 0.8 },
    { t: 'path', d: 'M20 28v3a12 12 0 0 0 24 0v-3', fill: 'none', stroke: '#C5B0F7', w: 3.4 },
    { t: 'path', d: 'M32 43v6M24.6 52.4h14.8', fill: 'none', stroke: '#A57A5E', w: 3.4 },
    gloss(26, 17, 4.4, 3, -30, 0.5),
  ],
  image: [
    { t: 'path', d: 'M9.4 15h45.2a3.6 3.6 0 0 1 3.6 3.6v26.8a3.6 3.6 0 0 1-3.6 3.6H9.4a3.6 3.6 0 0 1-3.6-3.6V18.6A3.6 3.6 0 0 1 9.4 15Z', fill: 'g:gold' },
    { t: 'path', d: 'M11.6 20h40.8v22.4H11.6Z', fill: 'g:sky' },
    { t: 'circle', cx: 42, cy: 26, r: 4, fill: 'g:gold' },
    { t: 'path', d: 'M11.6 42.4l11-12.4 9.4 10 7-7 13 9.4Z', fill: 'g:mint' },
    gloss(20, 22, 4.4, 2.6, -20, 0.4),
  ],
  camera: [
    shadow(32, 52, 16, 3),
    { t: 'path', d: 'M21.4 15.4h9.2l2.8 4.6h8.6a4 4 0 0 1 4 4v21a4 4 0 0 1-4 4H21.4a4 4 0 0 1-4-4v-21a4 4 0 0 1 4-4h3Z', fill: 'g:lilac' },
    { t: 'circle', cx: 32, cy: 33, r: 10.4, fill: 'g:cream' },
    { t: 'circle', cx: 32, cy: 33, r: 6.6, fill: '#8B7BB8' },
    { t: 'circle', cx: 29.4, cy: 30.4, r: 2.2, fill: '#FFFFFF', o: 0.8 },
    { t: 'circle', cx: 47, cy: 24, r: 2.4, fill: 'g:gold' },
    gloss(24, 21, 4, 2.4, -20, 0.45),
  ],
  upload: [
    { t: 'path', d: 'M14 36v10.4a4 4 0 0 0 4 4h28a4 4 0 0 0 4-4V36', fill: 'none', stroke: '#A9DBBB', w: 5 },
    { t: 'path', d: 'M32 40V12', fill: 'none', stroke: '#7FB896', w: 5 },
    { t: 'path', d: 'M32 8.6 21 20.4c-1.6 1.6-.6 4.4 1.6 4.4h18.8c2.2 0 3.2-2.8 1.6-4.4Z', fill: 'g:mint' },
    gloss(26, 18, 3.6, 2.2, -26, 0.55),
  ],
  chat: [
    { t: 'path', d: 'M12 16.4h40a5 5 0 0 1 5 5v19a5 5 0 0 1-5 5H26l-9.6 7.6c-1.6 1.2-3.4.2-3.4-1.8V20.4a5 5 0 0 1-1-4Z', fill: 'g:peach' },
    dot(22, 30, 2.6, '#FFFFFF', 0.9),
    dot(32, 30, 2.6, '#FFFFFF', 0.9),
    dot(42, 30, 2.6, '#FFFFFF', 0.9),
    gloss(21, 22, 5, 3, -20, 0.4),
  ],
  palette: [
    { t: 'path', d: 'M32 9c13 0 23 8.4 23 19.4 0 6.4-4.8 9.4-9.4 9.4h-3.4c-3 0-5 2-5 4.6 0 1.8.8 3 1.6 4.4.8 1.4 1.2 2.8.4 4.2-1 1.6-3.2 2.2-6 2.2C19 53.2 9 43.6 9 31S19 9 32 9Z', fill: 'g:cream' },
    { t: 'circle', cx: 21, cy: 24, r: 5.4, fill: 'g:rose' },
    { t: 'circle', cx: 33, cy: 18.6, r: 5, fill: 'g:gold' },
    { t: 'circle', cx: 44, cy: 25, r: 4.6, fill: 'g:sky' },
    { t: 'circle', cx: 44.6, cy: 38, r: 4.2, fill: 'g:mint' },
    gloss(22, 14, 5, 3, -30, 0.4),
  ],
  mountain: [
    { t: 'circle', cx: 45, cy: 18, r: 6.4, fill: 'g:gold' },
    { t: 'path', d: 'M6 48 22.6 20l16.8 28Z', fill: 'g:mint' },
    { t: 'path', d: 'M28 48l13-20 17 20Z', fill: 'g:sky' },
    { t: 'path', d: 'M20 24.4 22.6 20l3.4 5.6-3.4 2Z', fill: '#FFFDF6', o: 0.9 },
    { t: 'path', d: 'M6 48h52', fill: 'none', stroke: '#7FB896', w: 3, o: 0.7 },
  ],
  bin: [
    shadow(32, 56, 14, 3.2),
    { t: 'path', d: 'M17 23.6h30l-3 27.4a4.4 4.4 0 0 1-4.4 4H24.4a4.4 4.4 0 0 1-4.4-4Z', fill: 'g:cream' },
    { t: 'path', d: 'M18.6 31.4h26.8l-.6 5.4H19.2Z', fill: '#EAD0B2', o: 0.45 },
    { t: 'path', d: 'M10.6 17.6h42.8a3.4 3.4 0 0 1 0 6.8H10.6a3.4 3.4 0 0 1 0-6.8Z', fill: 'g:mint' },
    { t: 'path', d: 'M26 12.6h12a2.8 2.8 0 0 1 0 5.6H26a2.8 2.8 0 0 1 0-5.6Z', fill: 'g:moss' },
    { t: 'path', d: 'M27 35v15M37 35v15', fill: 'none', stroke: '#E4D3C4', w: 2.4 },
    gloss(21.4, 30, 3.4, 6, -14, 0.35),
  ],
  tree: [
    { t: 'path', d: 'M29.4 48h5.2v10h-5.2Z', fill: 'g:cocoa' },
    { t: 'path', d: 'M32 8.6 43 24H21Z', fill: 'g:moss' },
    { t: 'path', d: 'M32 18 47 36H17Z', fill: 'g:mint' },
    { t: 'path', d: 'M32 27 50 47H14Z', fill: 'g:moss' },
    { t: 'path', d: 'M32 4.4l1.6 3.6 3.6 1.6-3.6 1.6L32 14.8l-1.6-3.6L26.8 9.6l3.6-1.6Z', fill: 'g:gold' },
    dot(24, 40, 2.2, 'g:gold', 0.95),
    dot(39, 33, 2, 'g:blush', 0.95),
    dot(34, 43, 1.8, 'g:sky', 0.95),
    dot(45, 43, 1.6, 'g:gold', 0.9),
  ],
};

export const MOMENT_NAMES = Object.keys(MOMENTS) as MomentName[];

/** Reactions and their house drawings (one icon each, no emoji). */
export const REACTION_MOMENT = {
  love: 'heart',
  joy: 'faceJoy',
  wow: 'faceWow',
  laugh: 'faceLaugh',
  grateful: 'hands',
  sparkle: 'sparkle',
} as const;

/** The sticker shelf, in the order it is offered to the writer. */
export const STICKER_SHELF: MomentName[] = [
  'sparkle',
  'twinkle',
  'star',
  'moon',
  'heart',
  'hearts',
  'rose',
  'blossom',
  'bouquet',
  'butterfly',
  'dove',
  'cake',
  'gift',
  'balloon',
  'confetti',
  'clover',
  'sunflower',
  'coffee',
  'note',
  'bear',
  'snowflake',
  'ring',
];

/** Cards written before the house set carry system emoji; they still open. */
const LEGACY: Record<string, MomentName> = {
  '✨': 'sparkle',
  '🌙': 'moon',
  '⭐': 'star',
  '💫': 'twinkle',
  '❤️': 'heart',
  '❤': 'heart',
  '🌹': 'rose',
  '🌸': 'blossom',
  '💐': 'bouquet',
  '🦋': 'butterfly',
  '🕊️': 'dove',
  '🕊': 'dove',
  '🎂': 'cake',
  '🎁': 'gift',
  '🎈': 'balloon',
  '🎉': 'confetti',
  '🍀': 'clover',
  '🌻': 'sunflower',
  '☕': 'coffee',
  '🎵': 'note',
  '🧸': 'bear',
  '❄️': 'snowflake',
  '❄': 'snowflake',
  '💞': 'hearts',
  '💍': 'ring',
  '🌿': 'sprig',
  '🙏': 'hands',
  '🫶': 'hands',
  '🥰': 'faceJoy',
  '😮': 'faceWow',
  '😂': 'faceLaugh',
  '💌': 'letter',
  '🌐': 'globe',
  '📖': 'book',
  '🎙️': 'mic',
  '🎙': 'mic',
  '🖼️': 'image',
  '🖼': 'image',
  '📸': 'camera',
  '📤': 'upload',
  '💬': 'chat',
  '📨': 'letter',
  '📘': 'book',
  '🎨': 'palette',
  '🏞️': 'mountain',
  '🏞': 'mountain',
  '🗑️': 'bin',
  '🗑': 'bin',
  '🎄': 'tree',
  '👑': 'crown',
  '🤴': 'crown',
};

/** Resolves either a house name or an old emoji to a drawable illustration. */
export function momentKey(value: string | null | undefined): MomentName | null {
  if (!value) return null;
  if (value in MOMENTS) return value as MomentName;
  return LEGACY[value] ?? null;
}

export function isMoment(value: string): value is MomentName {
  return value in MOMENTS;
}

/** Stored stickers may be a mix of old emoji and new names. */
export function momentList(stickers: string[] | undefined): MomentName[] {
  if (!stickers) return [];
  const out: MomentName[] = [];
  for (const sticker of stickers) {
    const key = momentKey(sticker);
    if (key && !out.includes(key)) out.push(key);
  }
  return out;
}

function stops(key: string): Stop {
  return MOMENT_PALETTE[key] ?? MOMENT_PALETTE.rose;
}

export function gradientId(key: string, prefix: string): string {
  return `${prefix}-${key}`;
}

/** Radial "clay" gradient: lit from above-left, settling into its own shade. */
export function gradientDefs(prefix: string): string {
  return MOMENT_GRADIENT_KEYS.map((key) => {
    const { light, mid, deep } = stops(key);
    const id = gradientId(key, prefix);
    return `<radialGradient id="${id}" cx="33%" cy="25%" r="82%"><stop offset="0" stop-color="${light}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${deep}"/></radialGradient>`;
  }).join('');
}

export function filterDefs(prefix: string): string {
  return `<filter id="${prefix}-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.15"/></filter>`;
}

const paint = (fill: string | undefined, prefix: string): string | undefined => {
  if (!fill) return undefined;
  if (fill.startsWith('g:')) {
    const key = fill.slice(2);
    return `url(#${gradientId(key, prefix)})`;
  }
  return fill;
};

const attrs = (shape: { fill?: string; stroke?: string; w?: number; o?: number; blur?: boolean }, prefix: string): string => {
  const parts: string[] = [];
  const fill = paint(shape.fill, prefix);
  parts.push(`fill="${fill ?? 'none'}"`);
  if (shape.stroke) parts.push(`stroke="${shape.stroke}"`);
  if (shape.w) parts.push(`stroke-width="${shape.w}"`, 'stroke-linecap="round"', 'stroke-linejoin="round"');
  if (shape.o !== undefined) parts.push(`opacity="${shape.o}"`);
  if (shape.blur) parts.push(`filter="url(#${prefix}-soft)"`);
  return parts.join(' ');
};

/** Serialises one shape for the canvas rasteriser. */
export function shapeMarkup(shape: MomentShape, prefix: string): string {
  if (shape.t === 'g') {
    const parts: string[] = [];
    if (shape.tr) parts.push(`translate(${shape.tr[0]} ${shape.tr[1]})`);
    if (shape.rot) parts.push('translate(32 32)', `rotate(${shape.rot})`, 'translate(-32 -32)');
    if (shape.sc) parts.push(`translate(32 32) scale(${shape.sc}) translate(-32 -32)`);
    const transform = parts.length ? ` transform="${parts.join(' ')}"` : '';
    const opacity = shape.o !== undefined ? ` opacity="${shape.o}"` : '';
    return `<g${transform}${opacity}>${shape.s.map((child) => shapeMarkup(child, prefix)).join('')}</g>`;
  }
  if (shape.t === 'path') return `<path d="${shape.d}" ${attrs(shape, prefix)}/>`;
  if (shape.t === 'circle') return `<circle cx="${shape.cx}" cy="${shape.cy}" r="${shape.r}" ${attrs(shape, prefix)}/>`;
  const rot = shape.rot ? ` transform="rotate(${shape.rot} ${shape.cx} ${shape.cy})"` : '';
  return `<ellipse cx="${shape.cx}" cy="${shape.cy}" rx="${shape.rx}" ry="${shape.ry}"${rot} ${attrs(shape, prefix)}/>`;
}

const PREFIX = 'mm';
const DATA_URL_CACHE = new Map<MomentName, string>();

/** A standalone illustration, ready for `new Image()` in the exporters. */
export function momentDataUrl(name: MomentName): string {
  const cached = DATA_URL_CACHE.get(name);
  if (cached) return cached;
  const shapes = MOMENTS[name] ?? MOMENTS.sparkle;
  /* The same small lift the card gives the drawings in CSS, so a downloaded
     card matches what the writer saw on screen. */
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="192" height="192" style="filter:saturate(1.35) contrast(1.12)">` +
    `<defs>${gradientDefs(PREFIX)}${filterDefs(PREFIX)}</defs>` +
    shapes.map((shape) => shapeMarkup(shape, PREFIX)).join('') +
    `</svg>`;
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  DATA_URL_CACHE.set(name, url);
  return url;
}
