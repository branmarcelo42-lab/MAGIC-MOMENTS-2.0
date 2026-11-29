import { useMemo } from 'react';
import { Mascot } from './Mascot';

interface SparklesProps {
  count?: number;
  dense?: boolean;
}

/** Ambient magical particles. Motion is disabled via CSS for reduced-motion users. */
export function Sparkles({ count = 22, dense = false }: SparklesProps) {
  const dots = useMemo(
    () =>
      Array.from({ length: count }, (_, index) => {
        const seed = (index + 1) * 9301;
        const rand = (offset: number) => ((seed * (offset + 7)) % 997) / 997;
        return {
          left: `${Math.round(rand(1) * 1000) / 10}%`,
          top: `${Math.round(rand(2) * 1000) / 10}%`,
          size: 2 + Math.round(rand(3) * 4),
          delay: `${Math.round(rand(4) * 120) / 10}s`,
          duration: `${8 + Math.round(rand(5) * 90) / 10}s`,
          opacity: 0.25 + Math.round(rand(6) * 55) / 100,
        };
      }),
    [count],
  );

  return (
    <div className={`sparkles ${dense ? 'sparkles--dense' : ''}`} aria-hidden="true">
      {dots.map((dot, index) => (
        <span
          key={index}
          className="sparkles__dot"
          style={{
            left: dot.left,
            top: dot.top,
            width: dot.size,
            height: dot.size,
            animationDelay: dot.delay,
            animationDuration: dot.duration,
            opacity: dot.opacity,
          }}
        />
      ))}
    </div>
  );
}

interface MagiLineProps {
  text: string;
  compact?: boolean;
  tone?: 'default' | 'soft';
}

export function MagiLine({ text, compact = false, tone = 'default' }: MagiLineProps) {
  return (
    <div className={`magi-line magi-line--${tone}`}>
      <Mascot size={compact ? 66 : 96} className="magi-line__avatar" decorative />
      <p className="magi-line__bubble">
        <span className="magi-line__name">MAGI</span>
        {text}
      </p>
    </div>
  );
}
