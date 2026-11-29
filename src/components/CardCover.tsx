import { OCCASION_META } from '../data/templates';
import { themeOf, themeStyle } from '../data/themes';
import { CardPhoto } from './CardPhoto';
import { CardDesign } from './CardDesign';
import { cardTemplateOf } from '../data/designs';
import { Moment } from './Moment';
import { useT } from '../i18n/useT';
import type { SharePayload } from '../types';
import type { CardSize } from './CardArt';

interface CardCoverProps {
  payload: SharePayload;
  size?: CardSize;
  className?: string;
}

/**
 * The front cover of a traditional greeting card: occasion artwork, the
 * recipient's name and a decorative frame. The card opens to reveal CardArt.
 */
export function CardCover({ payload, size = 'lg', className = '' }: CardCoverProps) {
  const t = useT(payload.l);
  const theme = themeStyle(payload.t);
  const themeData = themeOf(payload.t);
  const meta = OCCASION_META[payload.o];
  const design = cardTemplateOf(payload.ds);

  return (
    <div
      className={`card-cover card-cover--${size} ${className}`}
      style={theme}
      data-theme={payload.t}
      data-photo={payload.bg ? 'true' : undefined}
      aria-label={`${t('a11y.cardCover')}: ${payload.r || t('app.brand')}`}
    >
      <CardPhoto background={payload.bg} theme={payload.t} />
      <div className={`card-cover__pattern card-art__pattern--${themeData.pattern}`} aria-hidden="true" />
      {design ? <CardDesign art={design.frontCoverArt} place="cover" /> : null}
      <span className="card-cover__sheen" aria-hidden="true" />

      {/* Foil-stamped corner flourishes, like a printed card. */}
      <span className="card-cover__corners" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>

      <div className="card-cover__inner">
        <p className="card-cover__occasion">
          <Moment name={meta.moment} size="1em" /> {t(`create.occasion.${payload.o}`)}
        </p>

        <span className="card-cover__rule" aria-hidden="true">
          <i>✦</i>
        </span>

        <p className="card-cover__for">{t('reveal.for', { recipient: payload.r || '—' })}</p>

        <span className="card-cover__ornament" aria-hidden="true">
          ❦
        </span>

        <footer className="card-cover__footer">
          <strong>MAGIC MOMENTS</strong>
          <span>{t('app.tagline')}</span>
        </footer>
      </div>
    </div>
  );
}
