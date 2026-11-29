import { NavLink } from './NavLink';
import { setLanguage, useMagic } from '../lib/store';
import { LANGS, type Lang } from '../types';
import { useT } from '../i18n/useT';
import { Mascot } from './Mascot';
import { Moment } from './Moment';
import { RoyalIdentity } from './RoyalWelcome';

export function TopBar({ minimal = false }: { minimal?: boolean }) {
  const t = useT();
  const { notifications, profile } = useMagic();
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <header className={`topbar ${minimal ? 'topbar--minimal' : ''}`}>
      <div className="topbar__inner">
        <a className="brand" href="#/">
          <Mascot size={40} className="brand__magi" decorative />
          <span className="brand__text">
            <strong>{t('app.brand')}</strong>
            <small>{t('app.tagline')}</small>
          </span>
        </a>

        {!minimal ? (
          <nav className="topbar__nav" aria-label="Main">
            <NavLink to="/">{t('nav.home')}</NavLink>
            <NavLink to="/create">{t('nav.create')}</NavLink>
            <NavLink to="/cards">{t('nav.myCards')}</NavLink>
            <NavLink to="/reminders">{t('nav.reminders')}</NavLink>
            <NavLink to="/alerts" className="topbar__alerts">
              {t('nav.notifications')}
              {unread > 0 ? (
                <span className="badge" aria-label={t('notif.unreadCount', { n: unread })}>
                  {unread > 9 ? '9+' : unread}
                </span>
              ) : null}
            </NavLink>
          </nav>
        ) : null}

        {!minimal && profile.name && profile.title ? <RoyalIdentity variant="chip" /> : null}

        <label className="lang-picker">
          <span className="sr-only">{t('a11y.language')}</span>
          <span aria-hidden="true" className="lang-picker__glyph">
            <Moment name="globe" size="1em" />
          </span>
          <select
            value={profile.language}
            onChange={(event) => setLanguage(event.target.value as Lang)}
            aria-label={t('a11y.language')}
          >
            {LANGS.map((lang) => (
              <option key={lang} value={lang}>
                {t(`lang.${lang}` as `lang.${Lang}`)}
              </option>
            ))}
          </select>
        </label>
      </div>
    </header>
  );
}
