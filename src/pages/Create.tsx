import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { CardArt } from '../components/CardArt';
import { Moment } from '../components/Moment';
import { CardCover } from '../components/CardCover';
import { LiveCardPreview } from '../components/LiveCardPreview';
import { Mascot } from '../components/Mascot';
import { SharePanel } from '../components/SharePanel';
import { Modal } from '../components/Modal';
import { MagiLine } from '../components/Sparkles';
import { VoicePlayer } from '../components/VoicePlayer';
import { MAX_STICKERS, OCCASION_META, STICKERS } from '../data/templates';
import {
  cardTemplateOf,
  cardTemplatesIn,
  CARD_TEMPLATE_CATEGORIES,
  type CardTemplateCategoryId,
} from '../data/designs';
import { SceneBackdrop } from '../components/SceneBackdrop';
import { CardAudio } from '../components/CardAudio';
import { SoundtrackPicker } from '../components/SoundtrackPicker';
import { MusicUpload } from '../components/MusicUpload';
import { useVoicePlayback } from '../lib/useVoicePlayback';
import { useCardMusic } from '../lib/useCardMusic';
import { THEME_LIST } from '../data/themes';
import { trackOf, trackTitle } from '../data/music';
import { sfx } from '../lib/sfx';
import { messageIdeas } from '../i18n/messages';
import { ROYAL, fillName, royalName } from '../i18n/royal';
import { useT } from '../i18n/useT';
import type { TKey } from '../i18n/translations';
import { buildPayload, navigate, parseRoute } from '../lib/share';
import { clearDraft, findCard, newCardDraft, saveCard, saveDraft, useMagic } from '../lib/store';
import { backgroundSrc } from '../lib/background';
import { backgroundTemplateName } from '../lib/scene';
import { deleteRemoteMusic, deleteRemoteVoice, publishCard } from '../lib/api';
import {
  deleteMusic,
  deleteVoice,
  getMusic,
  getVoice,
  musicBox,
  putMusic,
  putVoice,
  RecordingError,
  startRecording,
  type ActiveRecording,
} from '../lib/audio';
import {
  OCCASIONS,
  type Card,
  type CardDraft,
  type OccasionId,
  type SharePayload,
} from '../types';

const TOTAL_CHAPTERS = 8;

/** Deterministic pixie-dust motes: no layout reads and no per-frame JavaScript. */
const PIXIE_DUST = Array.from({ length: 26 }, (_, index) => {
  const seed = (index + 3) * 7919;
  const rand = (offset: number) => ((seed * (offset + 5)) % 997) / 997;
  return {
    left: 44 + rand(1) * 52,
    top: 6 + rand(2) * 88,
    size: 3 + rand(3) * 7,
    dx: -40 - rand(4) * 240,
    dy: -50 + rand(5) * 100,
    delay: rand(6) * 0.22,
    duration: 0.85 + rand(7) * 0.75,
  };
});

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener?.('change', sync);
    return () => query.removeEventListener?.('change', sync);
  }, []);
  return reduced;
}

/** Gold filigree corners drawn on every paper page. */
function BookCorners() {
  return (
    <span className="book-corners" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

function PixieDust() {
  return (
    <span className="book__dust" aria-hidden="true">
      {PIXIE_DUST.map((mote, index) => (
        <i
          key={index}
          style={
            {
              left: `${mote.left}%`,
              top: `${mote.top}%`,
              width: mote.size,
              height: mote.size,
              animationDelay: `${mote.delay}s`,
              animationDuration: `${mote.duration}s`,
              '--dx': `${mote.dx}px`,
              '--dy': `${mote.dy}px`,
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}

function isOccasion(value: string | null): value is OccasionId {
  return Boolean(value) && (OCCASIONS as string[]).includes(value as string);
}

function emptyReactions() {
  return { love: 0, joy: 0, wow: 0, laugh: 0, grateful: 0, sparkle: 0 };
}

export function CreatePage() {
  const route = parseRoute(window.location.hash);
  const editId = route.query?.get('edit') ?? null;
  const rawChapter = Number(route.query?.get('ch') ?? '1');
  const chapter = Number.isFinite(rawChapter) ? Math.min(TOTAL_CHAPTERS, Math.max(1, Math.round(rawChapter))) : 1;
  const occasionParam = route.query?.get('occasion') ?? null;

  const { profile, draft: storedDraft } = useMagic();
  const t = useT();

  const [draft, setDraft] = useState<CardDraft>(() => {
    const base = storedDraft ?? newCardDraft(profile.language, isOccasion(occasionParam) ? occasionParam : null);
    if (isOccasion(occasionParam) && !base.recipient && !base.message) {
      return { ...base, occasion: occasionParam };
    }
    return base;
  });
  const [loadedEdits, setLoadedEdits] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [filter, setFilter] = useState<CardTemplateCategoryId | 'all'>('all');
  const [musicVolume, setMusicVolume] = useState(70);
  const [sfxOn, setSfxOn] = useState(sfx.isEnabled);
  const [musicSheet, setMusicSheet] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [showShare, setShowShare] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState('');
  /* The card's music, whether it comes from the library or the sender's file. */
  const [musicUrl, setMusicUrl] = useState('');
  const senderMusic = useCardMusic({ soundtrack: draft.soundtrack, src: musicUrl, initialVolume: 70 });

  /* the physical page turn */
  const [turn, setTurn] = useState<{ id: number; from: number; to: number } | null>(null);
  const [celebration, setCelebration] = useState<number | null>(null);
  const turnTimer = useRef<number | null>(null);
  const celebrationTimer = useRef<number | null>(null);
  const navigationLock = useRef(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownChapter = useRef(chapter);
  const reducedMotion = usePrefersReducedMotion();

  /* voice recorder */
  const [voiceUrl, setVoiceUrl] = useState('');
  const [voiceBlob, setVoiceBlob] = useState<Blob | null>(null);
  const [voiceState, setVoiceState] = useState<'idle' | 'requesting' | 'recording' | 'saving'>('idle');
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [voiceError, setVoiceError] = useState('');
  const recorderRef = useRef<ActiveRecording | null>(null);
  const tickRef = useRef<number | null>(null);

  /* Load a card into the storybook when editing an existing one. */
  useEffect(() => {
    if (!editId || loadedEdits === editId) return;
    const card = findCard(editId);
    if (card) {
      setDraft({
        id: card.id,
        occasion: card.occasion,
        theme: card.theme,
        recipient: card.recipient,
        sender: card.sender,
        message: card.message,
        language: card.language,
        soundtrack: card.soundtrack,
        stickers: card.stickers,
        selectedCardTemplateId: card.selectedCardTemplateId ?? null,
        background: card.background ?? null,
        selectedBackgroundTemplateId: card.selectedBackgroundTemplateId ?? null,
        customMusic: card.customMusic ?? null,
        hasVoice: card.hasVoice,
        voiceSeconds: card.voiceSeconds,
      });
      setFilter('all');
      setLoadedEdits(editId);
      setSavedId(null);
      setShowShare(false);
    }
  }, [editId, loadedEdits]);

  /* A new card follows the interface language; editing keeps the card's own. */
  useEffect(() => {
    if (editId) return;
    setDraft((current) =>
      current.language === profile.language ? current : { ...current, language: profile.language },
    );
  }, [profile.language, editId]);

  /* Persist the draft so a refresh never loses work. */
  useEffect(() => {
    if (savedId) return;
    const timer = window.setTimeout(() => saveDraft(draft), 220);
    return () => window.clearTimeout(timer);
  }, [draft, savedId]);

  /* Existing voice message for this card id. */
  useEffect(() => {
    let alive = true;
    let objectUrl = '';
    void getVoice(draft.id).then((blob) => {
      if (blob && alive) {
        objectUrl = URL.createObjectURL(blob);
        setVoiceUrl(objectUrl);
      }
    });
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [draft.id]);

  /* The sender's own track, loaded once per card. */
  useEffect(() => {
    if (!draft.customMusic) {
      setMusicUrl('');
      return undefined;
    }
    let alive = true;
    let objectUrl = '';
    void getMusic(draft.id).then((blob) => {
      if (!blob || !alive) return;
      objectUrl = URL.createObjectURL(blob);
      setMusicUrl(objectUrl);
    });
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.id, draft.customMusic?.name]);

  useEffect(() => {
    const unsubscribeSfx = sfx.subscribe((enabled) => setSfxOn(enabled));
    musicBox.setVolume(0.7);
    return () => {
      unsubscribeSfx();
      musicBox.stop();
      if (tickRef.current) window.clearInterval(tickRef.current);
      recorderRef.current?.cancel();
    };
  }, []);

  const chapterTitle = t(`ch.${chapter}` as TKey);
  const royal = ROYAL[profile.language];
  const royalDisplay = royalName(profile.title, profile.name, profile.language);
  const magiText =
    royalDisplay && chapter === 1
      ? fillName(royal.chapterHello, royalDisplay)
      : royalDisplay && chapter === 8
        ? fillName(royal.readyHello, royalDisplay)
        : t(`magi.${chapter}` as TKey);

  const ideas = useMemo(
    () => (draft.occasion ? messageIdeas(draft.language, draft.occasion, draft.recipient) : []),
    [draft.occasion, draft.language, draft.recipient],
  );

  const previewPayload: SharePayload = useMemo(
    () => ({
      v: 1,
      id: draft.id,
      o: draft.occasion ?? 'justbecause',
      t: draft.theme,
      r: draft.recipient,
      s: draft.sender,
      m: draft.message,
      l: draft.language,
      st: draft.soundtrack,
      k: draft.stickers,
      c: Date.now(),
      ds: draft.selectedCardTemplateId,
      bg: draft.background,
      sc: draft.selectedBackgroundTemplateId,
    }),
    [draft],
  );

  const gallery = cardTemplatesIn(filter);
  const senderVoice = useVoicePlayback(voiceUrl, {
    onDuck: senderMusic.duck,
    onUnduck: senderMusic.unduck,
  });
  const chosenTemplate = cardTemplateOf(draft.selectedCardTemplateId);

  const canAdvance = chapter === 1 ? Boolean(draft.occasion) : chapter === 3 ? Boolean(draft.recipient.trim() && draft.message.trim()) : true;

  useEffect(() => {
    return () => {
      if (turnTimer.current) window.clearTimeout(turnTimer.current);
      if (celebrationTimer.current) window.clearTimeout(celebrationTimer.current);
    };
  }, []);

  /* Every chapter change (Continue, Back, a contents dot or browser history)
     lands keyboard focus on the new page's heading, never on a removed button. */
  useEffect(() => {
    if (shownChapter.current === chapter) return undefined;
    shownChapter.current = chapter;
    const frame = window.requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [chapter]);

  /**
   * Continue and Back both turn the right-hand page from right to left. The
   * new chapter is already underneath and interactive, so the animation never
   * blocks the journey; reduced-motion visitors go straight to the next page.
   */
  const go = (next: number) => {
    setFormError('');
    const target = Math.min(TOTAL_CHAPTERS, Math.max(1, next));
    if (target === chapter) return;
    /* A rapid second tap must never skip a chapter: one deliberate page turn
       at a time, then the new page accepts input again. */
    const now = Date.now();
    if (now < navigationLock.current) return;
    navigationLock.current = now + (reducedMotion ? 320 : 1000);

    const href = `/create?ch=${target}${editId ? `&edit=${editId}` : ''}`;

    sfx.cue('page-turn');
    if (target === TOTAL_CHAPTERS) window.setTimeout(() => sfx.cue('celebration-sparkle'), 380);

    if (!reducedMotion) {
      const id = Date.now();
      setTurn({ id, from: chapter, to: target });
      setCelebration(id);
      if (turnTimer.current) window.clearTimeout(turnTimer.current);
      turnTimer.current = window.setTimeout(() => setTurn(null), 1000);
      if (celebrationTimer.current) window.clearTimeout(celebrationTimer.current);
      celebrationTimer.current = window.setTimeout(() => setCelebration(null), 2700);
    }

    navigate(href);
  };

  const next = () => {
    if (chapter === 1 && !draft.occasion) {
      setFormError(t('create.needOccasion'));
      return;
    }
    if (chapter === 3 && !draft.recipient.trim()) {
      setFormError(t('create.required'));
      return;
    }
    if (chapter === 3 && !draft.message.trim()) {
      setFormError(t('create.required'));
      return;
    }
    go(chapter + 1);
  };

  const startOver = () => {
    clearDraft();
    setDraft(newCardDraft(profile.language, null));
    setSavedId(null);
    setShowShare(false);
    setVoiceUrl('');
    setFilter('all');
    go(1);
  };

  /* ------------------------------------------------------------- recording */

  const beginRecording = async () => {
    setVoiceError('');
    setVoiceState('requesting');
    try {
      const recorder = await startRecording();
      recorderRef.current = recorder;
      setVoiceState('recording');
      setRecordSeconds(0);
      tickRef.current = window.setInterval(() => setRecordSeconds((value) => value + 1), 1000);
    } catch (error) {
      const code = error instanceof RecordingError ? error.code : 'failed';
      setVoiceError(
        code === 'denied' ? t('create.micDenied') : code === 'unsupported' ? t('create.micUnsupported') : t('error.generic'),
      );
      setVoiceState('idle');
    }
  };

  const finishRecording = async () => {
    const recorder = recorderRef.current;
    if (tickRef.current) {
      window.clearInterval(tickRef.current);
      tickRef.current = null;
    }
    if (!recorder) {
      setVoiceState('idle');
      return;
    }
    setVoiceState('saving');
    try {
      const { blob, seconds } = await recorder.stop();
      await putVoice(draft.id, blob);
      setVoiceBlob(blob);
      setVoiceUrl(URL.createObjectURL(blob));
      setDraft((current) => ({ ...current, hasVoice: true, voiceSeconds: seconds }));
    } catch {
      setVoiceError(t('error.generic'));
    } finally {
      recorderRef.current = null;
      setVoiceState('idle');
    }
  };

  const removeVoice = async () => {
    if (voiceUrl) URL.revokeObjectURL(voiceUrl);
    setVoiceUrl('');
    setVoiceBlob(null);
    setDraft((current) => ({ ...current, hasVoice: false, voiceSeconds: 0 }));
    await deleteVoice(draft.id);
    const existing = findCard(draft.id);
    if (existing) void deleteRemoteVoice(existing);
  };

  /** Takes the sender's own track off the card, everywhere it was stored. */
  const removeCustomMusic = async () => {
    setDraft((current) => ({ ...current, customMusic: null }));
    setMusicUrl('');
    await deleteMusic(draft.id);
    const existing = findCard(draft.id);
    if (existing) void deleteRemoteMusic(existing);
  };

  /** The mic jewel inside the card: record, stop, preview, or delete later. */
  const toggleCardVoice = () => {
    if (voiceState === 'recording') {
      void finishRecording();
      return;
    }
    if (voiceUrl) {
      void senderVoice.toggle();
      return;
    }
    void beginRecording();
  };

  /* ------------------------------------------------------------------ save */

  const publish = async (card: Card, withShare: boolean, blob: Blob | null) => {
    setPublishing(true);
    setPublishError('');
    try {
      const voice = blob ?? (card.hasVoice ? await getVoice(card.id) : null);
      const music = card.customMusic ? await getMusic(card.id) : null;
      await publishCard(card, voice, music);
      if (withShare) setShowShare(true);
    } catch {
      setPublishError(t('create.publishError'));
    } finally {
      setPublishing(false);
    }
  };

  const handleSave = (withShare: boolean) => {
    if (!draft.occasion) {
      setFormError(t('create.needOccasion'));
      go(1);
      return;
    }
    if (!draft.recipient.trim() || !draft.message.trim()) {
      setFormError(t('create.required'));
      go(3);
      return;
    }
    const existing = findCard(draft.id);
    const card: Card = {
      id: draft.id,
      occasion: draft.occasion,
      theme: draft.theme,
      recipient: draft.recipient.trim(),
      sender: draft.sender.trim(),
      message: draft.message.trim(),
      language: draft.language,
      soundtrack: draft.soundtrack,
      stickers: draft.stickers,
      selectedCardTemplateId: draft.selectedCardTemplateId,
      background: draft.background ?? null,
      selectedBackgroundTemplateId: draft.selectedBackgroundTemplateId ?? null,
      customMusic: draft.customMusic ?? null,
      hasVoice: draft.hasVoice,
      voiceSeconds: draft.voiceSeconds,
      createdAt: existing?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
      openedCount: existing?.openedCount ?? 0,
      lastOpenedAt: existing?.lastOpenedAt ?? null,
      reactions: existing?.reactions ?? emptyReactions(),
      publishedAt: existing?.publishedAt,
      ownerToken: existing?.ownerToken,
    };
    saveCard(card);
    clearDraft();
    setSavedId(card.id);
    setShowShare(false);
    setPublishError('');
    musicBox.stop();
    const capturedVoice = voiceBlob;
    setVoiceBlob(null);
    void publish(card, withShare, capturedVoice);
  };

  const retryPublish = () => {
    const card = savedId ? findCard(savedId) : undefined;
    if (card) void publish(card, false, null);
  };

  const savedCard = savedId ? findCard(savedId) : undefined;
  const hasContent = Boolean(draft.recipient || draft.message);

  return (
    <div className="page create-page book-experience">
      <div className="book-stage">
        <div className="book" role="group" aria-label={t('a11y.book')}>
          <div className="book__page book__page--left">
            <BookCorners />
            <div className="book-page__frame">
              <p className="book-page__kicker">{t('book.contents')}</p>
              <h2 className="book-page__heading">{t('book.yourCard')}</h2>

              <div className="book-page__plate">
                <LiveCardPreview
                  payload={previewPayload}
                  scene={draft.selectedBackgroundTemplateId}
                  hasVoice={draft.hasVoice}
                  audio={
                    <CardAudio
                      voice={
                        voiceUrl || voiceState === 'recording'
                          ? {
                              playing: voiceState === 'recording' || senderVoice.playing,
                              recording: voiceState === 'recording',
                              progress: voiceState === 'recording' ? 100 : senderVoice.progress,
                              onToggle: toggleCardVoice,
                            }
                          : null
                      }
                      music={{
                        playing: senderMusic.playing,
                        label: draft.customMusic?.name,
                        onToggle: () => {
                          if (draft.customMusic || draft.soundtrack !== 'none') void senderMusic.toggle();
                          else setMusicSheet(true);
                        },
                      }}
                    />
                  }
                />
              </div>
              <p className="book-page__caption">
                {draft.occasion ? t(`create.occasion.${draft.occasion}`) : t('create.needOccasion')}
              </p>

              <nav className="chapter-rail chapter-rail--book" aria-label={t('a11y.live')}>
                {Array.from({ length: TOTAL_CHAPTERS }, (_, index) => index + 1).map((index) => (
                  <button
                    key={index}
                    type="button"
                    className={`chapter-dot ${index === chapter ? 'is-current' : ''} ${index < chapter ? 'is-done' : ''}`}
                    aria-current={index === chapter ? 'step' : undefined}
                    aria-label={t(`ch.${index}` as TKey)}
                    disabled={index > 1 && !draft.occasion}
                    onClick={() => go(index)}
                  >
                    <span aria-hidden="true">{index}</span>
                  </button>
                ))}
                <span className="chapter-rail__bar" aria-hidden="true">
                  <span style={{ width: `${(chapter / TOTAL_CHAPTERS) * 100}%` }} />
                </span>
              </nav>

              <div className="book-page__guide">
                <span className="book-page__guide-magi">
                  <Mascot size={106} decorative className="book-page__magi" />
                  <span className="book-page__trail" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                </span>
                <div>
                  <p className="book-page__quote">“{t('book.quote')}”</p>
                  <p className="book-page__folio" aria-hidden="true">
                    ✦ {chapter} ✦
                  </p>
                </div>
              </div>
            </div>
          </div>

          <span className="book__spine" aria-hidden="true" />

          <div className="book__page book__page--right">
            <BookCorners />
            <div className="book-page__frame">
              <div className="storybook__top">
                <div>
                  <p className="eyebrow">
                    {royalDisplay ? fillName(royal.storybook, royalDisplay) : t('app.brand')}
                  </p>
          <h1 className="storybook__title" tabIndex={-1} ref={headingRef}>
            {chapterTitle}
          </h1>
          <p className="storybook__step">{t('create.step', { n: chapter })}</p>
          <span
            className="book-progress"
            role="progressbar"
            aria-label={t('a11y.live')}
            aria-valuemin={1}
            aria-valuemax={TOTAL_CHAPTERS}
            aria-valuenow={chapter}
          >
            <span style={{ width: `${(chapter / TOTAL_CHAPTERS) * 100}%` }} />
          </span>
        </div>
        <div className="storybook__top-actions">
          {hasContent ? (
            <button type="button" className="link-button" onClick={startOver}>
              {t('cards.newCard')}
            </button>
          ) : null}
          <a className="link-button" href="#/">
            {t('create.exit')}
          </a>
        </div>
      </div>

              <Fragment key={chapter}>
                <div className="book-chapter__magi">
                  {celebration ? (
                    <span className="book-chapter__cheer" aria-hidden="true">
                      ✦ {t('book.celebrateShort')} ✦
                    </span>
                  ) : null}
                  <MagiLine text={magiText} />
                </div>

                <section className="chapter">
            {chapter === 1 ? (
              <>
                <h2 className="chapter__title">{t('create.occasionTitle')}</h2>
                <p className="chapter__hint">{t('create.occasionHint')}</p>
                <ul className="occasion-grid occasion-grid--compact">
                  {OCCASIONS.map((occasion) => (
                    <li key={occasion}>
                      <button
                        type="button"
                        className={`occasion-chip ${draft.occasion === occasion ? 'is-selected' : ''}`}
                        style={{ '--chip-tint': OCCASION_META[occasion].tint } as CSSProperties}
                        aria-pressed={draft.occasion === occasion}
                        onClick={() => setDraft({ ...draft, occasion })}
                      >
                        <span className="occasion-chip__glyph" aria-hidden="true">
                          <Moment name={OCCASION_META[occasion].moment} size="1em" />
                        </span>
                        {t(`create.occasion.${occasion}`)}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}

            {chapter === 2 && draft.occasion ? (
              <>
                <p className="chapter__hint">{t('design.galleryHint')}</p>
                <div className="filter-row" role="group" aria-label={t('design.galleryTitle')}>
                  <button
                    type="button"
                    className={`filter ${filter === 'all' ? 'is-selected' : ''}`}
                    onClick={() => setFilter('all')}
                    aria-pressed={filter === 'all'}
                  >
                    {t('create.filterAll')}
                  </button>
                  {CARD_TEMPLATE_CATEGORIES.map((category) => (
                    <button
                      key={category.id}
                      type="button"
                      className={`filter ${filter === category.id ? 'is-selected' : ''}`}
                      onClick={() => setFilter(category.id)}
                      aria-pressed={filter === category.id}
                    >
                      <Moment name={category.moment} size="1em" /> {t(category.labelKey)}
                    </button>
                  ))}
                </div>
                <p className="fine-print">{t('design.count', { n: gallery.length })}</p>
                <ul className="template-grid">
                  {gallery.map((template) => {
                    const selected = draft.selectedCardTemplateId === template.cardTemplateId;
                    const category = CARD_TEMPLATE_CATEGORIES.find((item) => item.id === template.category);
                    /* Only card fields change here: the occasion label, the
                       palette, the coordinated illustrations, stickers and
                       soundtrack. The surrounding background template, the
                       message, the voice and the music are untouched. */
                    const sample: SharePayload = {
                      ...previewPayload,
                      r: template.sample,
                      o: template.occasion,
                      t: template.theme,
                      k: template.stickers,
                      st: template.soundtrack,
                      ds: template.cardTemplateId,
                      bg: null,
                      sc: null,
                    };
                    return (
                      <li key={template.cardTemplateId}>
                        <button
                          type="button"
                          className={`template-card ${selected ? 'is-selected' : ''}`}
                          aria-pressed={selected}
                          data-card-template={template.cardTemplateId}
                          onClick={() =>
                            setDraft((current) => ({
                              ...current,
                              occasion: template.occasion,
                              theme: template.theme,
                              stickers: template.stickers,
                              soundtrack: template.soundtrack,
                              selectedCardTemplateId: template.cardTemplateId,
                            }))
                          }
                        >
                          <span className="template-card__pair">
                            <span className="template-card__inside" aria-hidden="true">
                              <CardArt size="xs" payload={sample} />
                            </span>
                            <span className="template-card__cover" aria-hidden="true">
                              <CardCover size="xs" payload={sample} />
                            </span>
                          </span>
                          <span className="template-card__label">
                            <span>{template.name}</span>
                            <small>{category ? t(category.labelKey) : t(`create.occasion.${template.occasion}`)}</small>
                          </span>
                          <span className="template-card__use">
                            {selected ? t('design.selected') : t('design.use')}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : null}

            {chapter === 3 ? (
              <>
                <div className="form-grid">
                  <label className="field">
                    <span>{t('create.recipient')}</span>
                    <input
                      type="text"
                      value={draft.recipient}
                      onChange={(event) => setDraft({ ...draft, recipient: event.target.value })}
                      placeholder={t('create.recipientPlaceholder')}
                      maxLength={60}
                      autoComplete="off"
                    />
                  </label>
                  <label className="field">
                    <span>{t('create.sender')}</span>
                    <input
                      type="text"
                      value={draft.sender}
                      onChange={(event) => setDraft({ ...draft, sender: event.target.value })}
                      placeholder={t('create.senderPlaceholder')}
                      maxLength={60}
                      autoComplete="off"
                    />
                  </label>
                </div>
                <label className="field">
                  <span>{t('create.message')}</span>
                  <textarea
                    value={draft.message}
                    onChange={(event) => setDraft({ ...draft, message: event.target.value.slice(0, 600) })}
                    placeholder={t('create.messagePlaceholder')}
                    rows={6}
                    maxLength={600}
                  />
                  <small className="field__count">{t('create.messageCount', { n: draft.message.length })}</small>
                </label>
                {ideas.length > 0 ? (
                  <div className="idea-list">
                    <p className="chapter__hint">{t('create.messageIdeas')}</p>
                    {ideas.map((idea) => (
                      <button
                        type="button"
                        key={idea}
                        className="idea"
                        onClick={() => setDraft({ ...draft, message: idea.slice(0, 600) })}
                      >
                        <span>{idea}</span>
                        <em>{t('create.useIdea')}</em>
                      </button>
                    ))}
                  </div>
                ) : null}
              </>
            ) : null}

            {chapter === 4 ? (
              <>
                <h3 className="chapter__sub">{t('create.themeLabel')}</h3>
                <ul className="theme-grid">
                  {THEME_LIST.map((theme) => (
                    <li key={theme.id}>
                      <button
                        type="button"
                        className={`theme-swatch ${draft.theme === theme.id ? 'is-selected' : ''}`}
                        aria-pressed={draft.theme === theme.id}
                        onClick={() => setDraft({ ...draft, theme: theme.id })}
                      >
                        <span
                          className="theme-swatch__chip"
                          aria-hidden="true"
                          style={{
                            background: `linear-gradient(140deg, ${theme.bg[0]}, ${theme.bg[1]} 55%, ${theme.bg[2]})`,
                          }}
                        />
                        <span>{t(theme.nameKey)}</span>
                      </button>
                    </li>
                  ))}
                </ul>

                <section className="scene-choice scene-choice--launcher" aria-labelledby="scene-choice-title">
                  <h3 className="chapter__sub" id="scene-choice-title">
                    {t('scene.title')}
                  </h3>
                  <p className="chapter__hint">{t('scene.hint')}</p>
                  <div className="bg-launcher">
                    <span className="bg-launcher__art" aria-hidden="true">
                      <SceneBackdrop scene={draft.selectedBackgroundTemplateId} />
                    </span>
                    <span className="bg-launcher__text">
                      <strong>
                        {backgroundTemplateName(draft.selectedBackgroundTemplateId) ??
                          (draft.selectedBackgroundTemplateId?.kind === 'upload' ? t('bgPage.yourPhoto') : t('scene.keep'))}
                      </strong>
                      <small>{t('bgPage.separate')}</small>
                    </span>
                    <button
                      type="button"
                      className="button button--primary"
                      onClick={() => {
                        saveDraft(draft);
                        navigate('/background');
                      }}
                    >
                      {t('bgPage.open')} →
                    </button>
                  </div>
                </section>

                {draft.background ? (
                  <section className="bg-choice" aria-labelledby="legacy-photo-title">
                    <h3 className="chapter__sub" id="legacy-photo-title">
                      {t('bg.legacyTitle')}
                    </h3>
                    <p className="chapter__hint">{t('bg.legacyHint')}</p>
                    <div className="bg-choice__current">
                      <span
                        className="bg-choice__thumb"
                        aria-hidden="true"
                        style={{ backgroundImage: `url("${backgroundSrc(draft.background)}")` }}
                      />
                      <span className="bg-choice__label">{t('bg.legacyCurrent')}</span>
                      <button
                        type="button"
                        className="mini-button"
                        onClick={() => setDraft({ ...draft, background: null })}
                      >
                        {t('common.remove')}
                      </button>
                    </div>
                  </section>
                ) : null}

                <h3 className="chapter__sub">{t('create.stickersLabel')}</h3>
                <p className="chapter__hint">{t('create.stickersHint')}</p>
                <ul className="sticker-grid">
                  {STICKERS.map((sticker) => {
                    const active = draft.stickers.includes(sticker);
                    return (
                      <li key={sticker}>
                        <button
                          type="button"
                          className={`sticker ${active ? 'is-selected' : ''}`}
                          aria-pressed={active}
                          onClick={() =>
                            setDraft((current) => {
                              if (current.stickers.includes(sticker)) {
                                return { ...current, stickers: current.stickers.filter((item) => item !== sticker) };
                              }
                              if (current.stickers.length >= MAX_STICKERS) return current;
                              return { ...current, stickers: [...current.stickers, sticker] };
                            })
                          }
                        >
                          <Moment name={sticker} size="1.15em" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {draft.stickers.length > 0 ? (
                  <button type="button" className="link-button" onClick={() => setDraft({ ...draft, stickers: [] })}>
                    {t('create.clearStickers')}
                  </button>
                ) : null}
              </>
            ) : null}

            {chapter === 5 ? (
              <>
                <p className="chapter__hint">{t('create.voiceHint')}</p>
                <div className="voice-studio">
                  {voiceState === 'recording' ? (
                    <>
                      <p className="voice-studio__live">
                        <span className="pulse" aria-hidden="true" />
                        {t('create.recording')} · {recordSeconds}s
                      </p>
                      <button type="button" className="button button--danger button--lg" onClick={() => void finishRecording()}>
                        ■ {t('create.stop')}
                      </button>
                    </>
                  ) : voiceUrl ? (
                    <>
                      <p className="voice-studio__ok">✓ {t('create.voiceSaved')}</p>
                      <VoicePlayer src={voiceUrl} onDelete={() => void removeVoice()} />
                      <button type="button" className="link-button" onClick={() => void beginRecording()}>
                        {t('create.reRecord')}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="button button--primary button--lg"
                      onClick={() => void beginRecording()}
                      disabled={voiceState !== 'idle'}
                    >
                      <Moment name="mic" size="1em" /> {t('create.record')}
                    </button>
                  )}
                </div>
                <p className="mic-note">{t('create.micAsk')}</p>
                <p className="fine-print">{t('create.voiceLocalNote')}</p>
                {voiceError ? <p className="field__error" role="alert">{voiceError}</p> : null}
              </>
            ) : null}

            {chapter === 6 ? (
              <>
                <p className="chapter__hint">{t('create.musicHint')}</p>

                <div className="music-bar">
                  <div className="music-bar__volume">
                    <label htmlFor="music-volume">{t('create.musicVolume')}</label>
                    <input
                      id="music-volume"
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={musicVolume}
                      onChange={(event) => {
                        const next = Number(event.target.value);
                        setMusicVolume(next);
                        musicBox.setVolume(next / 100);
                      }}
                    />
                    <strong>{musicVolume}%</strong>
                  </div>
                  <div className="music-bar__sfx">
                    <span>{t('create.sfxTitle')}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={sfxOn}
                      className={`switch ${sfxOn ? 'is-on' : ''}`}
                      onClick={() => sfx.setEnabled(!sfxOn)}
                    >
                      <span className="switch__dot" aria-hidden="true" />
                      {sfxOn ? t('create.sfxOn') : t('create.sfxOff')}
                    </button>
                  </div>
                </div>
                <p className="fine-print">{t('create.sfxHint')}</p>

                <button
                  type="button"
                  className="button button--ghost music-library-link"
                  onClick={() => {
                    saveDraft(draft);
                    navigate('/music');
                  }}
                >
                  ♪ {t('musicPage.open')} →
                </button>

                <SoundtrackPicker
                  value={draft.soundtrack}
                  onChange={(id) => {
                    setDraft((current) => ({ ...current, soundtrack: id, customMusic: null }));
                    setMusicUrl('');
                    void deleteMusic(draft.id);
                  }}
                />

                <section className="music-own" aria-labelledby="music-own-title">
                  <h3 className="chapter__sub" id="music-own-title">
                    {t('music.uploadTitle')}
                  </h3>
                  <p className="chapter__hint">{t('music.uploadNote')}</p>
                  <MusicUpload
                    value={draft.customMusic}
                    url={musicUrl}
                    onPick={(music, blob) => {
                      void putMusic(draft.id, blob);
                      setDraft((current) => ({ ...current, customMusic: music, soundtrack: 'none' }));
                    }}
                    onRemove={() => void removeCustomMusic()}
                  />
                </section>
              </>
            ) : null}

            {chapter === 7 ? (
              <>
                <p className="chapter__hint">{t('create.revealHint')}</p>
                <div className="preview-scene">
                  <SceneBackdrop scene={draft.selectedBackgroundTemplateId} />
                  <div className="preview-stage">
                    <figure className="preview-stage__item">
                      <CardCover payload={previewPayload} size="sm" />
                      <figcaption>{t('create.coverLabel')}</figcaption>
                    </figure>
                    <figure className="preview-stage__item">
                      <CardArt
                        payload={previewPayload}
                        size="sm"
                        hasVoice={draft.hasVoice}
                        audio={
                          <CardAudio
                            voice={{
                              playing: voiceState === 'recording' || senderVoice.playing,
                              recording: voiceState === 'recording',
                              progress: voiceState === 'recording' ? 100 : senderVoice.progress,
                              onToggle: toggleCardVoice,
                            }}
                            music={{
                              playing: senderMusic.playing,
                              label: draft.customMusic?.name,
                              onToggle: () => {
                                if (draft.customMusic || draft.soundtrack !== 'none') void senderMusic.toggle();
                                else setMusicSheet(true);
                              },
                            }}
                          />
                        }
                      />
                      <figcaption>{t('create.insideLabel')}</figcaption>
                    </figure>
                  </div>
                  <div className="preview-scene__actions">
                    <button type="button" className="mini-button" onClick={() => setMusicSheet(true)}>
                      ♪ {t('create.pickMusic')}
                    </button>
                    {draft.hasVoice && voiceUrl ? (
                      <button type="button" className="mini-button mini-button--danger" onClick={() => void removeVoice()}>
                        {t('common.remove')}
                      </button>
                    ) : null}
                  </div>
                  {voiceState === 'recording' ? (
                    <p className="voice-status voice-status--live" role="status">
                      <span className="pulse" aria-hidden="true" />
                      {t('create.recording')} · {recordSeconds}s
                    </p>
                  ) : null}
                  {voiceState === 'requesting' ? <p className="voice-status">{t('create.micAsk')}</p> : null}
                  {voiceError ? (
                    <p className="field__error" role="alert">
                      {voiceError}
                    </p>
                  ) : null}
                </div>
              </>
            ) : null}

            {chapter === 8 ? (
              <>
                <p className="chapter__hint">{t('create.readyHint')}</p>

                {savedCard ? (
                  <div className="saved-panel">
                    <p className="saved-panel__ok">✓ {t('create.saved')}</p>
                    {publishing ? <p className="saved-panel__sync">{t('create.publishing')}</p> : null}
                    {publishError && !publishing ? (
                      <div className="saved-panel__error">
                        <p className="field__error" role="alert">
                          {publishError}
                        </p>
                        <button type="button" className="button button--ghost" onClick={retryPublish}>
                          {t('reveal.retry')}
                        </button>
                      </div>
                    ) : null}
                    <MagiLine text={t('magi.saved')} compact />
                    <div className="form-actions">
                      <a className="button button--primary" href="#/cards">
                        {t('cards.title')}
                      </a>
                      <a className="button button--ghost" href={`#/v/${savedCard.id}`}>
                        {t('reveal.replay')}
                      </a>
                      <button
                        type="button"
                        className="button button--ghost"
                        onClick={() => setShowShare((value) => !value)}
                        disabled={!savedCard.publishedAt || publishing}
                      >
                        {t('share.title')}
                      </button>
                    </div>
                    {showShare && savedCard.publishedAt ? <SharePanel payload={buildPayload(savedCard)} /> : null}
                  </div>
                ) : (
                  <>
                    <ul className="summary">
                      <li>
                        <span>{t('create.occasionTitle')}</span>
                        <strong>{draft.occasion ? t(`create.occasion.${draft.occasion}`) : '—'}</strong>
                      </li>
                      <li>
                        <span>{t('create.recipient')}</span>
                        <strong>{draft.recipient || '—'}</strong>
                      </li>
                      <li>
                        <span>{t('create.themeLabel')}</span>
                        <strong>{t(THEME_LIST.find((theme) => theme.id === draft.theme)?.nameKey ?? 'theme.midnight-bloom')}</strong>
                      </li>
                      <li>
                        <span>{t('design.galleryTitle')}</span>
                        <strong>{chosenTemplate ? chosenTemplate.name : '—'}</strong>
                      </li>
                      <li>
                        <span>{t('scene.title')}</span>
                        <strong>
                          {backgroundTemplateName(draft.selectedBackgroundTemplateId) ??
                            (draft.selectedBackgroundTemplateId?.kind === 'upload' ? t('bgPage.yourPhoto') : t('scene.keep'))}
                        </strong>
                      </li>
                      <li>
                        <span>{t('create.voiceTitle')}</span>
                        <strong>
                          {draft.hasVoice ? (
                            <>
                              <Moment name="mic" size="0.9em" /> {t('create.voiceSeconds', { n: draft.voiceSeconds })}
                            </>
                          ) : (
                            t('common.no')
                          )}
                        </strong>
                      </li>
                      <li>
                        <span>{t('create.musicTitle')}</span>
                        <strong>
                          {draft.customMusic
                            ? `${draft.customMusic.name} · ${t('music.custom')}`
                            : draft.soundtrack !== 'none' && trackOf(draft.soundtrack)
                              ? trackTitle(trackOf(draft.soundtrack)!, t)
                              : t('create.musicNone')}
                        </strong>
                      </li>
                    </ul>
                    <div className="form-actions">
                      <button type="button" className="button button--primary button--lg" onClick={() => handleSave(false)}>
                        {t('create.save')}
                      </button>
                      <button type="button" className="button button--ghost button--lg" onClick={() => handleSave(true)}>
                        {t('create.saveShare')}
                      </button>
                    </div>
                  </>
                )}
              </>
            ) : null}

            {formError ? (
              <p className="field__error" role="alert">
                {formError}
              </p>
            ) : null}

                </section>
              </Fragment>
            </div>
          </div>

          {turn ? (
            <div className="book__turn" key={turn.id} aria-hidden="true">
              <div className="book__leaf">
                <div className="book__leaf-face book__leaf-face--front">
                  <div className="book__leaf-page">
                    <span className="book__leaf-ornament" aria-hidden="true">
                      ✦
                    </span>
                    <p className="book__leaf-step">{t('create.step', { n: turn.from })}</p>
                    <h2>{t(`ch.${turn.from}` as TKey)}</h2>
                    <span className="book__leaf-rule" aria-hidden="true">
                      ❦
                    </span>
                    <div className="book__leaf-lines" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                    </div>
                    <span className="book__leaf-folio" aria-hidden="true">
                      {turn.from}
                    </span>
                  </div>
                </div>
                <div className="book__leaf-face book__leaf-face--back">
                  <div className="book__leaf-page book__leaf-page--back">
                    <span className="book__leaf-watermark" aria-hidden="true">
                      ✦
                    </span>
                  </div>
                </div>
              </div>
              <span className="book__turn-shade" />
              <PixieDust />
            </div>
          ) : null}
        </div>
      </div>

    {/* One navigation bar for the whole journey: it sticks to the
        bottom of the viewport, sits above the turning page, and never
        scrolls away under the chapter's content. */}
    <div className="chapter-nav">
      <button
        type="button"
        className="button button--ghost"
        onClick={() => go(chapter - 1)}
        disabled={chapter === 1}
      >
        ← {t('create.back')}
      </button>
      <span className="chapter-nav__step" aria-hidden="true">
        {chapter} / {TOTAL_CHAPTERS}
      </span>
      <button
        type="button"
        className="button button--primary"
        onClick={() => (chapter === TOTAL_CHAPTERS ? handleSave(true) : next())}
        disabled={chapter < TOTAL_CHAPTERS && !canAdvance}
        aria-label={chapter === TOTAL_CHAPTERS ? t('create.saveShare') : undefined}
      >
        {t('create.continue')} →
      </button>
    </div>

      <Modal open={musicSheet} onClose={() => setMusicSheet(false)} title={t('create.pickMusic')} wide>
        <SoundtrackPicker
          value={draft.soundtrack}
          onChange={(id) => setDraft((current) => ({ ...current, soundtrack: id }))}
        />
      </Modal>

      <p className="sr-only" role="status" aria-live="polite">
        {turn ? t('book.turning') : celebration ? t('book.celebrate') : ''}
      </p>
    </div>
  );
}
