import { momentList } from '../data/moments';
import { Moment } from './Moment';

/**
 * The sender's decorative emojis, arranged around the card rather than on it:
 * above, along both sides, and near the bottom corners. Six fixed slots keep
 * the arrangement balanced and identical on every device, and the layer ignores
 * the pointer so a stray sticker can never steal a tap from the card.
 */
export function CardStickers({ stickers, className = '' }: { stickers: string[]; className?: string }) {
  const names = momentList(stickers).slice(0, 6);
  if (names.length === 0) return null;
  return (
    <div className={`card-scatter ${className}`} aria-hidden="true">
      {names.map((name, index) => (
        <span key={name} className={`card-scatter__item card-scatter__item--${index}`}>
          <Moment name={name} size="1em" />
        </span>
      ))}
    </div>
  );
}
