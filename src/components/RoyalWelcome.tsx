import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { MagiLine, Sparkles } from './Sparkles';
import { Mascot } from './Mascot';
import { Moment } from './Moment';
import { Modal } from './Modal';
import { LANGS, type Lang, type RoyalTitle } from '../types';
import { ROYAL, fillName, royalName } from '../i18n/royal';
import { setLanguage, setProfile, useMagic } from '../lib/store';
import { useT } from '../i18n/useT';

function RoyalChoices({
  value,
  onChange,
  compact = false,
}: {
  value: RoyalTitle | '';
  onChange: (title: RoyalTitle) => void;
  compact?: boolean;
}) {
  const { profile } = useMagic();
  const r = ROYAL[profile.language];
  return (
    <div className={`royal-choices ${compact ? 'royal-choices--compact' : ''}`} role="group" aria-label={r.titleQuestion}>
      {(['princess', 'prince'] as RoyalTitle[]).map((title) => (
        <button
          key={title}
          type="button"
          className={`royal-choice ${value === title ? 'is-chosen' : ''}`}
          aria-pressed={value === title}
          onClick={() => onChange(title)}
        >
          <span className="royal-choice__glyph" aria-hidden="true">
            <Moment name="crown" size="1em" />
          </span>
          <span className="royal-choice__label">{r[title]}</span>
          <span className="royal-choice__spark" aria-hidden="true">
            ✦
          </span>
        </button>
      ))}
    </div>
  );
}

function LanguageChip() {
  const t = useT();
  const { profile } = useMagic();
  return (
    <label className="royal-lang">
      <Moment name="globe" size="1em" />
      <span className="sr-only">{t('a11y.language')}</span>
      <select
        value={profile.language}
        aria-label={t('a11y.language')}
        onChange={(event) => setLanguage(event.target.value as Lang)}
      >
        {LANGS.map((lang) => (
          <option key={lang} value={lang}>
            {t(`lang.${lang}` as `lang.${Lang}`)}
          </option>
        ))}
      </select>
    </label>
  );
}

/** The first pages of a creation journey: royal title, name, then MAGI's welcome. */
export function RoyalGate({
  enterHref,
  startFresh = false,
}: {
  /** Chapter 1 of the book, opened by the welcome's final button. */
  enterHref?: string;
  /** A new journey asks again, starting with both answers blank. */
  startFresh?: boolean;
} = {}) {
  const { profile } = useMagic();
  const r = ROYAL[profile.language];
  const t = useT();
  const [step, setStep] = useState<'title' | 'name' | 'welcome'>('title');
  const [title, setTitle] = useState<RoyalTitle | ''>(startFresh ? '' : profile.title || '');
  const [name, setName] = useState(startFresh ? '' : profile.name);
  const [chosen, setChosen] = useState<RoyalTitle | null>(null);

  useEffect(() => {
    document.body.classList.add('has-modal');
    return () => document.body.classList.remove('has-modal');
  }, []);

  useEffect(() => {
    if (step !== 'title') return undefined;
    const timer = window.setTimeout(() => {
      document.querySelector<HTMLElement>('.royal-choice')?.focus();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [step]);

  const display = useMemo(() => royalName(title, name.trim(), profile.language), [title, name, profile.language]);

  const choose = (next: RoyalTitle) => {
    setChosen(next);
    setTitle(next);
    window.setTimeout(() => setStep('name'), 420);
  };

  const submitName = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    setName(name.trim());
    setStep('welcome');
  };

  const enter = () => {
    if (!title || !name.trim()) return;
    setProfile({ title, name: name.trim() });
    /* The welcome opens the book itself, not the homepage. Replacing the
       history entry keeps Back inside the new journey. */
    if (enterHref) window.location.replace(`${window.location.pathname}#${enterHref}`);
  };

  return createPortal(
    <div className="fairy-gate" role="dialog" aria-modal="true" aria-labelledby="royal-title">
      <Sparkles count={36} dense />

      <div className="fairy-gate__scene">
        <div className={`fairy-cover ${step !== 'title' ? 'is-lit' : ''}`}>
          <span className="fairy-cover__aura" aria-hidden="true" />
          <div className="fairy-cover__book">
            <span className="fairy-cover__pages" aria-hidden="true" />
            <span className="fairy-cover__spine" aria-hidden="true" />
            <span className="fairy-cover__corner fairy-cover__corner--tl" aria-hidden="true">❧</span>
            <span className="fairy-cover__corner fairy-cover__corner--tr" aria-hidden="true">❧</span>
            <span className="fairy-cover__corner fairy-cover__corner--bl" aria-hidden="true">❧</span>
            <span className="fairy-cover__corner fairy-cover__corner--br" aria-hidden="true">❧</span>
            <div className="fairy-cover__plate">
              <p className="fairy-cover__kicker">{t('cover.kicker')}</p>
              <span className="fairy-cover__star" aria-hidden="true">
                ✦
              </span>
              <p className="fairy-cover__title">{t('app.brand')}</p>
              <span className="fairy-cover__rule" aria-hidden="true">
                <i>❦</i>
              </span>
              <p className="fairy-cover__tagline">{t('app.tagline')}</p>
              <span className="fairy-cover__seal" aria-hidden="true">
                ✧
              </span>
            </div>
          </div>
          <Mascot size={128} className="fairy-cover__magi" decorative />
          <p className="fairy-cover__note">{t('cover.note')}</p>
        </div>

        <div className={`fairy-gate__panel fairy-gate__panel--${step}`}>
          {step === 'title' ? (
            <section className="royal-step" key="title">
              <p className="eyebrow">{r.gate}</p>
              <h1 id="royal-title" className="royal-gate__title">
                {r.titleQuestion}
              </h1>
              <p className="royal-gate__hint">{r.titleHint}</p>
              <RoyalChoices value={chosen ?? ''} onChange={choose} />
            </section>
          ) : null}

          {step === 'name' ? (
            <section className="royal-step" key="name">
              <p className="eyebrow">{r.gate}</p>
              <h1 id="royal-title" className="royal-gate__title">
                {r.nameQuestion}
              </h1>
              <p className="royal-gate__hint">{r.nameHint}</p>
              <form className="royal-name" onSubmit={submitName}>
                <label className="sr-only" htmlFor="royal-name">
                  {r.nameQuestion}
                </label>
                <div className="royal-name__row">
                  <span className="royal-name__crown" aria-hidden="true">
                    <Moment name="crown" size="1.1em" />
                  </span>
                  <input
                    id="royal-name"
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value.slice(0, 40))}
                    placeholder={r.namePlaceholder}
                    autoComplete="given-name"
                    maxLength={40}
                    autoFocus
                  />
                </div>
                <button type="submit" className="button button--primary button--lg" disabled={!name.trim()}>
                  {r.continue} →
                </button>
              </form>
              <button type="button" className="link-button royal-back" onClick={() => setStep('title')}>
                ← {r.change}
              </button>
            </section>
          ) : null}

          {step === 'welcome' ? (
            <section className="royal-step royal-step--welcome" key="welcome">
              <p className="royal-welcome__crown" aria-hidden="true">
                <Moment name="crown" size="1.4em" />
              </p>
              <h1 id="royal-title" className="royal-welcome__name">
                {display}
              </h1>
              <MagiLine text={fillName(r.welcome, display)} compact />
              <button type="button" className="button button--primary button--lg fairy-gate__open" onClick={enter}>
                {t('cover.open')}
              </button>
              <button type="button" className="link-button royal-back" onClick={() => setStep('title')}>
                ← {r.change}
              </button>
            </section>
          ) : null}
        </div>
      </div>

      <div className="fairy-gate__foot">
        <LanguageChip />
      </div>
    </div>,
    document.body,
  );
}

/** Chip in the top bar and the identity panel on the homepage; both open the editor. */
export function RoyalIdentity({ variant = 'chip' }: { variant?: 'chip' | 'panel' }) {
  const { profile } = useMagic();
  const r = ROYAL[profile.language];
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState<RoyalTitle | ''>(profile.title || '');
  const [name, setName] = useState(profile.name);

  const display = royalName(profile.title, profile.name, profile.language);

  const openEditor = () => {
    setTitle(profile.title || '');
    setName(profile.name);
    setOpen(true);
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!title || !trimmed) return;
    setProfile({ title, name: trimmed });
    setOpen(false);
  };

  return (
    <>
      {variant === 'chip' ? (
        <button type="button" className="royal-chip" onClick={openEditor} title={r.editTitle}>
          {profile.title ? <Moment name="crown" size="1em" /> : <span aria-hidden="true">✦</span>}
          <span className="royal-chip__name">{display || r.youAre}</span>
          <span className="royal-chip__edit" aria-hidden="true">
            ✎
          </span>
          <span className="sr-only">{r.change}</span>
        </button>
      ) : (
        <button type="button" className="royal-panel" onClick={openEditor}>
          <span className="royal-panel__crown" aria-hidden="true">
            {profile.title ? <Moment name="crown" size="1em" /> : '✦'}
          </span>
          <span className="royal-panel__copy">
            <span className="eyebrow">{r.youAre}</span>
            <strong>{display || r.youAre}</strong>
          </span>
          <span className="royal-panel__edit">{r.change}</span>
        </button>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={r.editTitle}>
        <p className="royal-gate__hint">{r.editHint}</p>
        <RoyalChoices value={title} onChange={setTitle} compact />
        <form className="royal-edit" onSubmit={save}>
          <label className="field">
            <span>{r.nameQuestion}</span>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value.slice(0, 40))}
              placeholder={r.namePlaceholder}
              autoComplete="given-name"
              maxLength={40}
            />
          </label>
          <div className="confirm__actions">
            <button type="button" className="button button--ghost" onClick={() => setOpen(false)}>
              {r.cancel}
            </button>
            <button type="submit" className="button button--primary" disabled={!title || !name.trim()}>
              {r.save}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
