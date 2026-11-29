import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { CardPhoto } from './CardPhoto';
import { CardDesign } from './CardDesign';
import { cardTemplateOf } from '../data/designs';
import { Moment } from './Moment';
import { themeOf, themeStyle } from '../data/themes';
import type { OccasionId, SharePayload, ThemeId } from '../types';
import { useT } from '../i18n/useT';

export type CardSize = 'xs' | 'sm' | 'md' | 'lg';

interface CardArtProps {
  payload: SharePayload;
  size?: CardSize;
  className?: string;
  /** Used by the reveal page for its entrance animation. */
  revealed?: boolean;
  hasVoice?: boolean;
  /** The two in-card audio jewels, when this page is a live card. */
  audio?: ReactNode;
}

export function CardArt({
  payload,
  size = 'md',
  className = '',
  revealed = false,
  hasVoice = false,
  audio,
}: CardArtProps) {
  const t = useT(payload.l);
  const theme = themeStyle(payload.t);
  const themeData = themeOf(payload.t);
  const design = cardTemplateOf(payload.ds);
  const cardRef = useRef<HTMLElement>(null);

  /* The page is a fixed 3:4 card, so a long note starts on a smaller measure
     (see the data-fit rules) and is then eased down by measurement until it
     fits. Nothing is ever clipped off the page, however long the message is. */
  const length = payload.m.trim().length;
  const fit = length > 420 ? 'xlong' : length > 260 ? 'long' : length > 140 ? 'medium' : 'short';

  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card) return undefined;
    const inner = card.querySelector<HTMLElement>('.card-art__inner');
    const message = card.querySelector<HTMLElement>('.card-art__message');
    if (!inner || !message) return undefined;
    let alive = true;

    const fitMessage = () => {
      if (!alive) return;
      message.style.fontSize = '';
      const start = Number.parseFloat(window.getComputedStyle(message).fontSize);
      if (!Number.isFinite(start) || start <= 0) return;
      const floor = Math.max(7, start * 0.56);
      let size = start;
      let guard = 0;
      /* The inner column can grow past the page (a flex item's automatic
         minimum), so the page itself is the honest measure of overflow. */
      const overflows = () =>
        card.scrollHeight > card.clientHeight + 1 ||
        inner.scrollHeight > inner.clientHeight + 1 ||
        message.scrollHeight > message.clientHeight + 1;
      while (overflows() && size > floor && guard < 48) {
        size = Math.max(floor, size - Math.max(0.35, size * 0.04));
        message.style.fontSize = `${size}px`;
        guard += 1;
      }
    };

    fitMessage();
    const observer = new ResizeObserver(fitMessage);
    observer.observe(card);
    if (document.fonts?.ready) void document.fonts.ready.then(fitMessage).catch(() => undefined);

    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [payload.m, payload.r, payload.s, payload.k.length]);

  return (
    <article
      ref={cardRef}
      className={`card-art card-art--${size} ${revealed ? 'is-revealed' : ''} ${className}`}
      style={theme}
      data-theme={payload.t}
      data-fit={fit}
      data-photo={payload.bg ? 'true' : undefined}
      data-name={payload.r.trim().length > 16 ? 'long' : undefined}
      aria-label={t('a11y.cardPreview')}
    >
      <CardPhoto background={payload.bg} theme={payload.t} />
      <div className={`card-art__pattern card-art__pattern--${themeData.pattern}`} aria-hidden="true" />
      {design ? <CardDesign art={design.interiorArt} place="inside" /> : null}
      <div className="card-art__inner">
        <p className="card-art__occasion">{t(`create.occasion.${payload.o}` as `create.occasion.${OccasionId}`)}</p>
        <span className="card-art__star" aria-hidden="true">
          ✦
        </span>
        <h2 className="card-art__name">{payload.r || '—'}</h2>
        <span className="card-art__rule" aria-hidden="true" />
        <p className="card-art__message">{payload.m}</p>
        {payload.s ? <p className="card-art__sender">— {payload.s}</p> : null}
        {audio}
        <footer className="card-art__footer">
          <strong>MAGIC MOMENTS</strong>
          <span>{t('app.tagline')}</span>
        </footer>
      </div>
      {/* The in-card microphone jewel already says there is a voice message. */}
      {hasVoice && !audio ? (
        <span className="card-art__badge" title={t('reveal.voice')}>
          <Moment name="mic" size="0.9em" />
          <span className="sr-only">{t('reveal.voice')}</span>
        </span>
      ) : null}
    </article>
  );
}

/** Small card used in template gallery / dashboard grids. */
export function CardThumb({
  theme,
  occasion,
  stickers,
  recipient,
  size = 'sm',
}: {
  theme: ThemeId;
  occasion: OccasionId;
  stickers: string[];
  recipient: string;
  size?: CardSize;
}) {
  return (
    <CardArt
      size={size}
      payload={{
        v: 1,
        id: 'thumb',
        o: occasion,
        t: theme,
        r: recipient,
        s: '',
        m: '',
        l: 'en',
        st: 'none',
        k: stickers,
        c: 0,
      }}
    />
  );
}
