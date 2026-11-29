import type { CSSProperties } from 'react';
import { MagiLine, Sparkles } from '../components/Sparkles';
import { Mascot } from '../components/Mascot';
import { RoyalIdentity } from '../components/RoyalWelcome';
import { Moment } from '../components/Moment';
import { OCCASION_META } from '../data/templates';
import { OCCASIONS, type OccasionId } from '../types';
import { useMagic } from '../lib/store';
import { ROYAL, fillName, royalName } from '../i18n/royal';
import { useT } from '../i18n/useT';

export function HomePage() {
  const t = useT();
  const { profile, draft } = useMagic();
  const royal = ROYAL[profile.language];
  const display = royalName(profile.title, profile.name, profile.language);

  /* A journey already in the book is resumed untouched. Every other entry from
     the homepage is a new journey, so it begins with the royal welcome. */
  const hasActiveJourney = Boolean(
    draft &&
      (draft.occasion ||
        draft.recipient.trim() ||
        draft.message.trim() ||
        draft.selectedCardTemplateId ||
        draft.customMusic ||
        draft.hasVoice),
  );
  const createHref = (occasion?: OccasionId) => {
    const params = new URLSearchParams();
    if (occasion) params.set('occasion', occasion);
    if (!hasActiveJourney) params.set('new', '1');
    const query = params.toString();
    return query ? `#/create?${query}` : '#/create';
  };

  return (
    <div className="home">
      <section className="hero">
        <Sparkles count={26} />
        <div className="hero__copy">
          <p className="eyebrow">{t('home.kicker')}</p>
          <h1 className="hero__title">{t('home.title')}</h1>
          <p className="hero__subtitle">{t('home.subtitle')}</p>
          <div className="hero__actions">
            <a className="button button--primary button--lg" href={createHref()}>
              {t('home.ctaCreate')}
            </a>
            <a className="button button--ghost button--lg" href="#/cards">
              {t('home.ctaMyCards')}
            </a>
          </div>
        </div>

        <div className="hero__mascot">
          <Mascot size={280} className="hero__magi" />
          <MagiLine compact text={display ? fillName(royal.greeting, display) : royal.anonymous} />
        </div>
      </section>

      <section className="royal-strip">
        {display ? (
          <RoyalIdentity variant="panel" />
        ) : (
          <p className="name-card__saved">
            <span aria-hidden="true">✦</span> {royal.anonymous}
          </p>
        )}
      </section>

      <section className="section">
        <header className="section__head">
          <h2>{t('home.occasionsTitle')}</h2>
          <p>{t('home.occasionsBody')}</p>
        </header>
        <ul className="occasion-grid">
          {OCCASIONS.map((occasion) => {
            const meta = OCCASION_META[occasion];
            return (
              <li key={occasion}>
                <a
                  className="occasion-chip"
                  href={createHref(occasion)}
                  style={{ '--chip-tint': meta.tint } as CSSProperties}
                >
                  <span className="occasion-chip__glyph" aria-hidden="true">
                    <Moment name={meta.moment} size="1em" />
                  </span>
                  {t(`create.occasion.${occasion}`)}
                </a>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="section">
        <header className="section__head">
          <h2>{t('home.featuresTitle')}</h2>
        </header>
        <div className="feature-grid">
          {[
            { icon: 'book' as const, title: t('home.f1t'), body: t('home.f1b') },
            { icon: 'mic' as const, title: t('home.f2t'), body: t('home.f2b') },
            { icon: 'note' as const, title: t('home.f3t'), body: t('home.f3b') },
          ].map((feature) => (
            <article className="feature" key={feature.title}>
              <span className="feature__icon" aria-hidden="true">
                <Moment name={feature.icon} size="1.15em" />
              </span>
              <h3>{feature.title}</h3>
              <p>{feature.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section">
        <header className="section__head">
          <h2>{t('home.howTitle')}</h2>
        </header>
        <ol className="steps">
          {[
            { title: t('home.how1t'), body: t('home.how1b') },
            { title: t('home.how2t'), body: t('home.how2b') },
            { title: t('home.how3t'), body: t('home.how3b') },
          ].map((step, index) => (
            <li className="step" key={step.title}>
              <span className="step__number" aria-hidden="true">
                {index + 1}
              </span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="closing">
        <Sparkles count={14} />
        <Mascot size={120} decorative />
        <h2>{t('app.tagline')}</h2>
        <a className="button button--primary button--lg" href={createHref()}>
          {t('home.ctaCreate')}
        </a>
      </section>
    </div>
  );
}
