import { themeOf } from '../data/themes';
import { photoStyle, backgroundSrc, veilGradient } from '../lib/background';
import type { CardBackground, ThemeId } from '../types';
import type { CSSProperties } from 'react';

/**
 * The optional printed photo behind a card page. It sits under the type, the
 * frame and the theme pattern, and a veil of the card's own paper colour keeps
 * everything readable. Without a background nothing is rendered at all, so the
 * original design is untouched.
 */
export function CardPhoto({
  background,
  theme,
  className = '',
}: {
  background?: CardBackground | null;
  theme: ThemeId;
  className?: string;
}) {
  if (!background || !backgroundSrc(background)) return null;
  return (
    <span className={`card-photo ${className}`} aria-hidden="true" data-fit={background.fit}>
      <span className="card-photo__image" style={photoStyle(background)} />
      <span
        className="card-photo__veil"
        style={{ '--photo-veil': veilGradient(theme, background.veil) } as CSSProperties}
      />
    </span>
  );
}

export function photoVeil(theme: ThemeId, background: CardBackground): string {
  return veilGradient(theme, background.veil);
}

export { themeOf };
