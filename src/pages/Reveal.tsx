import { useEffect, useMemo, useRef, useState } from 'react';
import { CardArt } from '../components/CardArt';
import { CardCover } from '../components/CardCover';
import { CardPhoto } from '../components/CardPhoto';
import { Modal } from '../components/Modal';
import { SharePanel } from '../components/SharePanel';
import { Moment } from '../components/Moment';
import { REACTION_MOMENT } from '../data/moments';
import { MagiLine, Sparkles } from '../components/Sparkles';
import { Mascot } from '../components/Mascot';
import { CardAudio } from '../components/CardAudio';
import { CardStickers } from '../components/CardStickers';
import { SceneBackdrop } from '../components/SceneBackdrop';
import { useVoicePlayback } from '../lib/useVoicePlayback';
import { useCardMusic } from '../lib/useCardMusic';
import { REACTIONS, type ReactionId, type SharePayload } from '../types';
import { buildPayload, decodePayload } from '../lib/share';
import { applyCardMeta, resetCardMeta } from '../lib/meta';
import {
  ensurePublished,
  fetchPublicCard,
  isRemoteCardId,
  remotePayload,
  sendCardEvent,
  musicUrl as remoteMusicUrl,
  voiceUrl as remoteVoiceUrl,
  type RemoteCard,
} from '../lib/api';
import { addReaction, findCard, reactionsSentFor, recordOpen, useMagic } from '../lib/store';
import { getMusic, getVoice, musicBox } from '../lib/audio';
import { sfx } from '../lib/sfx';
import { themeOf, themeStyle } from '../data/themes';
import { cardTemplateOf } from '../data/designs';
import { CardDesign } from '../components/CardDesign';
import { useT } from '../i18n/useT';

/** How long the physical fold takes, in ms. Matches the CSS transition. */
const FOLD_MS = 1220;
const FOLD_REDUCED_MS = 120;

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

interface RevealPageProps {
  code?: string;
  mode: 'share' | 'owner';
}

export function RevealPage({ code, mode }: RevealPageProps) {
  const { cards } = useMagic();
  const isRemote = mode === 'share' && isRemoteCardId(code);

  const [remote, setRemote] = useState<RemoteCard | null>(null);
  const [remoteState, setRemoteState] = useState<'idle' | 'loading' | 'error' | 'missing'>('idle');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isRemote || !code) return undefined;
    let alive = true;
    setRemoteState('loading');
    setRemote(null);
    fetchPublicCard(code)
      .then((card) => {
        if (!alive) return;
        if (!card) {
          setRemoteState('missing');
          return;
        }
        setRemote(card);
        setRemoteState('idle');
      })
      .catch(() => {
        if (alive) setRemoteState('error');
      });
    return () => {
      alive = false;
    };
  }, [isRemote, code, attempt]);

  const payload = useMemo<SharePayload | null>(() => {
    if (!code) return null;
    if (mode === 'owner') {
      const card = findCard(code);
      return card ? buildPayload(card) : null;
    }
    if (isRemote) return remote ? remotePayload(remote) : null;
    return decodePayload(code);
  }, [code, mode, cards, isRemote, remote]);

  const t = useT(payload?.l);
  /* `open` is the resting state of the card; `folding` locks input for the
     duration of the physical open/close so rapid taps cannot interrupt it. */
  const [open, setOpen] = useState(false);
  const [folding, setFolding] = useState(false);
  /* Mirrors of the two flags above: guards must read the value at the moment
     of the tap, never a stale render's copy. */
  const openRef = useRef(false);
  const foldingRef = useRef(false);
  const [voiceUrl, setVoiceUrl] = useState('');
  const [musicUrl, setMusicUrl] = useState('');
  /* One music controller for both library tracks and the sender's own file. */
  const cardMusic = useCardMusic({ soundtrack: payload?.st ?? 'none', src: musicUrl, initialVolume: 60 });
  const voice = useVoicePlayback(voiceUrl, {
    onDuck: cardMusic.duck,
    onUnduck: cardMusic.unduck,
  });
  const [sent, setSent] = useState<ReactionId[]>([]);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);
  const [shareError, setShareError] = useState('');
  const [justReacted, setJustReacted] = useState<ReactionId | null>(null);

  const unfolding = useRef<number | null>(null);
  /* The instant the current fold stops being interruptible. A timer can be
     delayed by a backgrounded tab, so the deadline is checked as well. */
  const foldEndsAt = useRef(0);
  const coverRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!payload) {
      resetCardMeta();
      return undefined;
    }
    document.documentElement.lang = payload.l;
    applyCardMeta(payload);
    return () => {
      resetCardMeta();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload?.id, payload?.l, payload?.r, payload?.p]);

  /* Voice follows the card id only: a store update (an open being counted, for
     instance) must never restart playback. */
  useEffect(() => {
    if (!payload) return undefined;
    setSent(reactionsSentFor(payload.id));

    if (isRemote) {
      setVoiceUrl(remote?.hasVoice ? remoteVoiceUrl(remote.id, remote.updatedAt) : '');
      return undefined;
    }

    let alive = true;
    let objectUrl = '';
    void getVoice(payload.id).then((blob) => {
      if (blob && alive) {
        objectUrl = URL.createObjectURL(blob);
        setVoiceUrl(objectUrl);
      }
    });
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload?.id, isRemote, remote?.hasVoice, remote?.updatedAt]);

  /* The sender's own track: the local copy on their device, otherwise the
     published one from the card's backend. */
  useEffect(() => {
    if (!payload?.cm) {
      setMusicUrl('');
      return undefined;
    }
    if (isRemote) {
      setMusicUrl(remoteMusicUrl(payload.id, remote?.updatedAt ?? 0));
      return undefined;
    }
    let alive = true;
    let objectUrl = '';
    void getMusic(payload.id).then((blob) => {
      if (!alive) return;
      if (blob) {
        objectUrl = URL.createObjectURL(blob);
        setMusicUrl(objectUrl);
      } else if (payload.p) {
        setMusicUrl(remoteMusicUrl(payload.id, payload.c ?? 0));
      }
    });
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload?.id, payload?.cm?.name, isRemote, remote?.updatedAt]);

  /* Keep the note jewel honest if the box is stopped from elsewhere. */
  useEffect(() => musicBox.subscribe(() => undefined), []);

  /* Any pending unlock timer belongs to this card only. */
  useEffect(
    () => () => {
      if (unfolding.current !== null) window.clearTimeout(unfolding.current);
    },
    [],
  );

  /* A freshly opened card hands focus to its visible Close control; a closed
     one hands it back to the cover — but never on a first visit. */
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      closeRef.current?.focus({ preventScroll: true });
    } else if (wasOpen.current) {
      wasOpen.current = false;
      coverRef.current?.focus({ preventScroll: true });
    }
  }, [open]);

  /** Release the input lock only once the cover has finished travelling. */
  const isFolding = () => foldingRef.current && Date.now() < foldEndsAt.current;

  const releaseAfterFold = () => {
    if (unfolding.current !== null) window.clearTimeout(unfolding.current);
    foldEndsAt.current = Date.now() + (reducedMotion() ? FOLD_REDUCED_MS : FOLD_MS);
    unfolding.current = window.setTimeout(
      () => {
        foldingRef.current = false;
        setFolding(false);
      },
      reducedMotion() ? FOLD_REDUCED_MS : FOLD_MS,
    );
  };

  const closeCard = () => {
    if (!openRef.current || isFolding()) return;
    foldingRef.current = true;
    setFolding(true);
    openRef.current = false;
    setOpen(false);
    sfx.cue('paper-close');
    cardMusic.stop();
    voice.stop();
    releaseAfterFold();
  };

  /* Escape closes the card for keyboard users, mirroring a tap on the panel. */
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      closeCard();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const ownerCard = mode === 'owner' && payload ? findCard(payload.id) : undefined;

  if (isRemote && (remoteState === 'loading' || remoteState === 'idle') && !payload) {
    return (
      <div className="reveal-stage reveal-stage--loading">
        <Sparkles count={18} />
        <Mascot size={150} />
        <MagiLine text={t('reveal.loading')} compact />
        <p className="reveal-loading__hint" aria-live="polite">
          {t('reveal.loadingHint')}
        </p>
      </div>
    );
  }

  if (isRemote && remoteState === 'error') {
    return (
      <div className="reveal-stage reveal-stage--missing">
        <Sparkles count={16} />
        <Mascot size={150} />
        <h1>{t('reveal.loadError')}</h1>
        <p>{t('reveal.loadErrorBody')}</p>
        <div className="reveal-loading__actions">
          <button type="button" className="button button--primary" onClick={() => setAttempt((value) => value + 1)}>
            {t('reveal.retry')}
          </button>
          <a className="button button--ghost" href="#/">
            {t('reveal.goHome')}
          </a>
        </div>
      </div>
    );
  }

  if (!payload) {
    return (
      <div className="reveal-stage reveal-stage--missing">
        <Sparkles count={16} />
        <Mascot size={150} />
        <h1>{t('reveal.notFound')}</h1>
        <p>{t('reveal.notFoundBody')}</p>
        <a className="button button--primary button--lg" href="#/">
          {t('reveal.goHome')}
        </a>
      </div>
    );
  }

  const openCard = () => {
    if (openRef.current || isFolding()) return;
    foldingRef.current = true;
    setFolding(true);
    openRef.current = true;
    setOpen(true);
    sfx.cue('book-open');
    window.setTimeout(() => sfx.cue('soft-whoosh'), 260);
    if (isRemote) {
      void sendCardEvent(payload.id, { kind: 'open' });
    } else if (mode === 'share') {
      recordOpen(payload);
    }
    /* Nothing plays by itself: the recipient chooses voice or music with the
       two small buttons inside the card. */
    releaseAfterFold();
  };

  const react = (reaction: ReactionId) => {
    if (isRemote) {
      void sendCardEvent(payload.id, { kind: 'reaction', reaction });
    } else {
      addReaction(payload, reaction);
    }
    setSent((current) => (current.includes(reaction) ? current : [...current, reaction]));
    setJustReacted(reaction);
    sfx.cue(reaction === 'laugh' ? 'celebration-sparkle' : 'magic-chimes');
  };

  const openOwnerShare = async () => {
    if (!ownerCard) return;
    sfx.cue('soft-notification');
    setShareError('');
    if (ownerCard.publishedAt) {
      setShareOpen(true);
      return;
    }
    setShareBusy(true);
    try {
      await ensurePublished(ownerCard);
      setShareOpen(true);
    } catch {
      setShareError(t('create.publishError'));
    } finally {
      setShareBusy(false);
    }
  };

  return (
    <div className={`reveal-stage ${open ? 'is-open' : ''} ${payload.sc ? 'has-scene' : ''}`}>
      <SceneBackdrop scene={payload.sc} />
      <Sparkles count={open ? 28 : 18} dense={open} />

      {mode === 'owner' ? (
        <div className="reveal-banner">
          <span>{t('create.previewLive')}</span>
          <a href="#/cards">{t('cards.title')}</a>
        </div>
      ) : null}

      <div className={`reveal-hero ${open ? 'is-open' : ''}`}>
        <div className="reveal-intro" aria-hidden={open || undefined}>
          <Mascot size={150} className="reveal-intro__magi" />
          <MagiLine text={t('magi.reveal')} compact />
        </div>

        {open ? (
          <p className="reveal-experience__for">{t('reveal.for', { recipient: payload.r })}</p>
        ) : null}

        {/* A folded card: the inside panel is the right page and stays put; the
            cover is hinged on the fold and swings away to the left. */}
        <div className="card-stage">
          <CardStickers stickers={payload.k} />
          <div className={`fold-card ${open ? 'is-open' : ''}`} data-folding={folding ? 'true' : 'false'}>
            <div
              className="fold-card__inside"
              aria-hidden={!open || undefined}
              onClick={open ? closeCard : undefined}
            >
              <CardArt
                payload={payload}
                size="lg"
                hasVoice={Boolean(voiceUrl) || ownerCard?.hasVoice || remote?.hasVoice}
                audio={
                  voiceUrl || cardMusic.enabled ? (
                    <CardAudio
                      voice={
                        voiceUrl
                          ? {
                              playing: voice.playing,
                              progress: voice.progress,
                              seconds: remote?.voiceSeconds || ownerCard?.voiceSeconds,
                              onToggle: () => void voice.toggle(),
                            }
                          : null
                      }
                      music={
                        cardMusic.enabled
                          ? {
                              playing: cardMusic.playing,
                              label: payload.cm?.name,
                              onToggle: () => void cardMusic.toggle(),
                            }
                          : null
                      }
                    />
                  ) : null
                }
              />
              {/* The cover's shadow belongs to the page under it, so it can
                  never paint over the folded cover itself. */}
              <span className="fold-card__shade" aria-hidden="true" />
            </div>

            <button
              ref={coverRef}
              type="button"
              className="fold-card__cover"
              onClick={open ? closeCard : openCard}
              onTransitionEnd={(event) => {
                if (!foldingRef.current) return;
                if (event.target !== event.currentTarget || event.propertyName !== 'transform') return;
                if (unfolding.current !== null) {
                  window.clearTimeout(unfolding.current);
                  unfolding.current = null;
                }
                foldingRef.current = false;
                setFolding(false);
              }}
              aria-expanded={open}
              aria-label={t('reveal.tap')}
              aria-hidden={open || undefined}
              tabIndex={open ? -1 : 0}
            >
              <span className="fold-card__face fold-card__face--front">
                <CardCover payload={payload} size="lg" />
              </span>
              {/* The inside of the front cover carries the card's own palette,
                  pattern and type, so the opened card continues its design. */}
              <span
                className="fold-card__face fold-card__face--back"
                style={themeStyle(payload.t)}
                data-theme={payload.t}
                aria-hidden="true"
              >
                <CardPhoto background={payload.bg} theme={payload.t} />
                <span
                  className={`card-art__pattern card-art__pattern--${themeOf(payload.t).pattern}`}
                  aria-hidden="true"
                />
                {cardTemplateOf(payload.ds) ? (
                  <CardDesign art={cardTemplateOf(payload.ds)!.interiorArt} place="inside" />
                ) : null}
                <span className="fold-card__liner">
                  <span className="fold-card__liner-occasion">{t(`create.occasion.${payload.o}`)}</span>
                  <span className="fold-card__liner-ornament" aria-hidden="true">
                    ❦
                  </span>
                  <span className="fold-card__liner-for">{t('reveal.for', { recipient: payload.r || '—' })}</span>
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

        {open ? (
          <p className="fold-card__hint">{t('reveal.closeHint')}</p>
        ) : (
          <div className="reveal-cta">
            <p className="cover-open__cta">{t('reveal.tap')}</p>
            <p className="reveal-intro__from">{t('reveal.from', { sender: payload.s || t('notif.someone') })}</p>
          </div>
        )}
      </div>

      {open ? (
        <div className="reveal-experience">
          <div className="reveal-tools">
            {mode === 'owner' ? (
              <button type="button" className="mini-button" onClick={() => void openOwnerShare()} disabled={shareBusy}>
                {shareBusy ? t('create.publishing') : t('share.title')}
              </button>
            ) : (
              /* The recipient can keep the card too: the same panel saves the
                 animated card, the GIF or the image. */
              <button type="button" className="mini-button" onClick={() => setShareOpen(true)}>
                {t('share.title')}
              </button>
            )}

            <button ref={closeRef} type="button" className="mini-button" onClick={closeCard}>
              {t('reveal.close')}
            </button>
          </div>

          {shareError ? (
            <p className="field__error" role="alert">
              {shareError}
            </p>
          ) : null}

          <section className="reactions" aria-label={t('reveal.reactTitle')}>
            <h2>{t('reveal.reactTitle')}</h2>
            <div className="reaction-bar">
              {REACTIONS.map((reaction) => (
                <button
                  key={reaction}
                  type="button"
                  className={`reaction ${sent.includes(reaction) ? 'is-sent' : ''}`}
                  onClick={() => react(reaction)}
                  disabled={sent.includes(reaction)}
                  aria-pressed={sent.includes(reaction)}
                >
                  <span className="reaction__glyph" aria-hidden="true">
                    <Moment name={REACTION_MOMENT[reaction]} size="1em" />
                  </span>
                  <span className="reaction__label">{t(`reaction.${reaction}`)}</span>
                </button>
              ))}
            </div>
            <p className="reactions__thanks" role="status" aria-live="polite">
              {justReacted
                ? t('reveal.reacted', {
                    reaction: t(`reaction.${justReacted}`),
                    sender: payload.s || t('notif.someone'),
                  })
                : ''}
            </p>
            {mode === 'owner' && ownerCard ? (
              <p className="fine-print">
                {t('cards.opened', { n: ownerCard.openedCount })} · {t('reveal.openedTimes', { n: ownerCard.openedCount })}
              </p>
            ) : null}
          </section>

          <footer className="reveal-footer">
            <a className="button button--primary button--lg" href="#/create">
              {t('reveal.createOwn')}
            </a>
            <p className="fine-print">{t('reveal.poweredBy')}</p>
          </footer>
        </div>
      ) : null}

      <Modal open={shareOpen} onClose={() => setShareOpen(false)} title={t('share.title')} wide>
        <SharePanel payload={payload} />
      </Modal>
    </div>
  );
}
