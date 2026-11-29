import { useState, type ReactNode } from 'react';
import { CardArt } from './CardArt';
import { CardCover } from './CardCover';
import { CardDesign } from './CardDesign';
import { CardPhoto } from './CardPhoto';
import { CardStickers } from './CardStickers';
import { SceneBackdrop } from './SceneBackdrop';
import { cardTemplateOf } from '../data/designs';
import { themeOf, themeStyle } from '../data/themes';
import { useT } from '../i18n/useT';
import type { CardScene, SharePayload } from '../types';

/**
 * The sender's own card, always on screen while they build it.
 *
 * It renders exactly the payload the recipient will receive: the same cover,
 * the same interior page, the same stickers, the same music note and voice
 * jewel. Opening it is a local toggle, so browsing chapters and choices never
 * loses the open state or the editing step. It reuses the reveal page's
 * `fold-card` so the preview has the same folded board, hinge, liner and
 * opening animation, at a smaller size.
 */
export function LiveCardPreview({
  payload,
  scene,
  hasVoice = false,
  audio,
  className = '',
}: {
  payload: SharePayload;
  scene?: CardScene | null;
  hasVoice?: boolean;
  /** The card's own music/voice jewels, exactly as the recipient sees them. */
  audio?: ReactNode;
  className?: string;
}) {
  const t = useT(payload.l);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const design = cardTemplateOf(payload.ds);
  const theme = themeStyle(payload.t);
  const themeData = themeOf(payload.t);

  return (
    <div
      className={`live-preview ${open ? 'is-open' : ''} ${expanded ? 'is-expanded' : ''} ${className}`}
      data-live-preview
      data-expanded={expanded ? 'true' : 'false'}
    >
      <p className="live-preview__label">
        <span aria-hidden="true">✦</span> {t('create.previewLive')}
      </p>

      <div className="live-preview__stage">
        <SceneBackdrop scene={scene} />
        <div className="card-stage live-preview__stage-card">
          <CardStickers stickers={payload.k} />
          <div className={`fold-card ${open ? 'is-open' : ''}`}>
            <div
              className="fold-card__inside"
              aria-hidden={open ? undefined : true}
              onClick={open ? () => setOpen(false) : undefined}
            >
              <CardArt payload={payload} size="sm" hasVoice={hasVoice} audio={audio} />
              <span className="fold-card__shade" aria-hidden="true" />
            </div>

            <button
              type="button"
              className="fold-card__cover"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-label={open ? t('preview.closeCard') : t('preview.openCard')}
              aria-hidden={open || undefined}
              tabIndex={open ? -1 : 0}
            >
              <span className="fold-card__face fold-card__face--front">
                <CardCover payload={payload} size="sm" />
              </span>
              <span
                className="fold-card__face fold-card__face--back"
                style={theme}
                data-theme={payload.t}
                aria-hidden="true"
              >
                <CardPhoto background={payload.bg} theme={payload.t} />
                <span
                  className={`card-art__pattern card-art__pattern--${themeData.pattern}`}
                  aria-hidden="true"
                />
                {design ? <CardDesign art={design.interiorArt} place="inside" /> : null}
                <span className="fold-card__liner">
                  <span className="fold-card__liner-occasion">
                    {t(`create.occasion.${payload.o}`)}
                  </span>
                  <span className="fold-card__liner-ornament" aria-hidden="true">
                    ❦
                  </span>
                  <span className="fold-card__liner-for">
                    {t('reveal.for', { recipient: payload.r || '—' })}
                  </span>
                  <span className="fold-card__liner-rule" />
                  <span className="fold-card__liner-note">
                    {t('reveal.from', { sender: payload.s || t('notif.someone') })}
                  </span>
                  <span className="fold-card__liner-seal">✦</span>
                </span>
              </span>
            </button>
          </div>
        </div>
      </div>

      <div className="live-preview__bar">
        <button
          type="button"
          className="mini-button"
          aria-pressed={open}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? t('preview.closeCard') : t('preview.openCard')}
        </button>
        <button
          type="button"
          className="mini-button"
          aria-pressed={expanded}
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? t('preview.shrink') : t('preview.expand')}
        </button>
      </div>
      <p className="live-preview__hint">{t('preview.hint')}</p>
    </div>
  );
}
