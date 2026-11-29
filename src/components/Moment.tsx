import { useId } from 'react';
import {
  MOMENTS,
  MOMENT_PALETTE,
  gradientId,
  type MomentName,
  type MomentShape,
} from '../data/moments';

interface MomentProps {
  name: MomentName;
  /** Square edge length in px, or any CSS length (e.g. '1em'). */
  size?: number | string;
  className?: string;
  /** Only pass this where the illustration carries meaning on its own. */
  title?: string;
}

const paletteCache = new Map<MomentName, string[]>();

function palettesFor(name: MomentName): string[] {
  const cached = paletteCache.get(name);
  if (cached) return cached;
  const keys = new Set<string>();
  const walk = (shapes: MomentShape[]) => {
    for (const shape of shapes) {
      if (shape.t === 'g') walk(shape.s);
      else if (shape.fill?.startsWith('g:')) keys.add(shape.fill.slice(2));
    }
  };
  walk(MOMENTS[name] ?? []);
  const list = [...keys];
  paletteCache.set(name, list);
  return list;
}

function fillOf(fill: string | undefined, prefix: string): string | undefined {
  if (!fill) return undefined;
  return fill.startsWith('g:') ? `url(#${gradientId(fill.slice(2), prefix)})` : fill;
}

function renderShape(shape: MomentShape, prefix: string, key: number) {
  if (shape.t === 'g') {
    const parts: string[] = [];
    if (shape.tr) parts.push(`translate(${shape.tr[0]} ${shape.tr[1]})`);
    if (shape.rot) parts.push('translate(32 32)', `rotate(${shape.rot})`, 'translate(-32 -32)');
    if (shape.sc) parts.push('translate(32 32)', `scale(${shape.sc})`, 'translate(-32 -32)');
    return (
      <g key={key} transform={parts.join(' ') || undefined} opacity={shape.o}>
        {shape.s.map((child, index) => renderShape(child, prefix, index))}
      </g>
    );
  }
  const filter = shape.blur ? `url(#${prefix}-soft)` : undefined;
  if (shape.t === 'path') {
    return (
      <path
        key={key}
        d={shape.d}
        fill={fillOf(shape.fill, prefix) ?? 'none'}
        stroke={shape.stroke}
        strokeWidth={shape.w}
        strokeLinecap={shape.w ? 'round' : undefined}
        strokeLinejoin={shape.w ? 'round' : undefined}
        opacity={shape.o}
        filter={filter}
      />
    );
  }
  if (shape.t === 'circle') {
    return (
      <circle
        key={key}
        cx={shape.cx}
        cy={shape.cy}
        r={shape.r}
        fill={fillOf(shape.fill, prefix) ?? 'none'}
        stroke={shape.stroke}
        strokeWidth={shape.w}
        opacity={shape.o}
        filter={filter}
      />
    );
  }
  return (
    <ellipse
      key={key}
      cx={shape.cx}
      cy={shape.cy}
      rx={shape.rx}
      ry={shape.ry}
      transform={shape.rot ? `rotate(${shape.rot} ${shape.cx} ${shape.cy})` : undefined}
      fill={fillOf(shape.fill, prefix) ?? 'none'}
      stroke={shape.stroke}
      strokeWidth={shape.w}
      opacity={shape.o}
      filter={filter}
    />
  );
}

/**
 * One illustration from the MAGIC MOMENTS set. Every glyph shares the same
 * clay material, lighting direction and proportions, so a card decorated with
 * three of them still looks like one drawing.
 */
export function Moment({ name, size = 20, className = '', title }: MomentProps) {
  const raw = useId();
  const prefix = `mm${raw.replace(/[^a-zA-Z0-9]/g, '')}`;
  const shapes = MOMENTS[name] ?? MOMENTS.sparkle;
  const palettes = palettesFor(name);

  return (
    <svg
      className={`moment ${className}`.trim()}
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <defs>
        {palettes.map((key) => {
          const stop = MOMENT_PALETTE[key];
          if (!stop) return null;
          return (
            <radialGradient key={key} id={gradientId(key, prefix)} cx="33%" cy="25%" r="82%">
              <stop offset="0" stopColor={stop.light} />
              <stop offset="0.55" stopColor={stop.mid} />
              <stop offset="1" stopColor={stop.deep} />
            </radialGradient>
          );
        })}
        <filter id={`${prefix}-soft`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="1.15" />
        </filter>
      </defs>
      {shapes.map((shape, index) => renderShape(shape, prefix, index))}
    </svg>
  );
}
