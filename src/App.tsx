import { useEffect, useState } from 'react';
import { TopBar } from './components/TopBar';
import { Mascot } from './components/Mascot';
import { HomePage } from './pages/Home';
import { CreatePage } from './pages/Create';
import { BackgroundPage } from './pages/Background';
import { MusicPage } from './pages/Music';
import { MyCardsPage } from './pages/MyCards';
import { RevealPage } from './pages/Reveal';
import { RemindersPage } from './pages/Reminders';
import { NotificationsPage } from './pages/Notifications';
import { QrSheetPage } from './pages/QrSheet';
import { RoyalGate } from './components/RoyalWelcome';
import { parseRoute } from './lib/share';
import { useMagic } from './lib/store';
import { useT } from './i18n/useT';

export function App() {
  const [locationKey, setLocationKey] = useState(() =>
    typeof window === 'undefined' ? '' : `${window.location.pathname}${window.location.hash}`,
  );
  const { profile } = useMagic();
  const t = useT();

  useEffect(() => {
    const sync = () => setLocationKey(`${window.location.pathname}${window.location.hash}`);
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);

  const route = parseRoute(window.location.hash, window.location.pathname);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [locationKey]);

  useEffect(() => {
    document.documentElement.lang = profile.language;
  }, [profile.language]);

  useEffect(() => {
    const titles: Record<string, string> = {
      home: 'MAGIC MOMENTS — More Than a Card. A Connection.',
      create: `${t('nav.create')} · MAGIC MOMENTS`,
      background: `${t('bgPage.title')} · MAGIC MOMENTS`,
      music: `${t('musicPage.title')} · MAGIC MOMENTS`,
      cards: `${t('cards.title')} · MAGIC MOMENTS`,
      reminders: `${t('rem.title')} · MAGIC MOMENTS`,
      alerts: `${t('notif.title')} · MAGIC MOMENTS`,
      qr: `${t('share.qrTitle')} · MAGIC MOMENTS`,
    };
    if (route.name !== 'reveal' && route.name !== 'view') {
      document.title = titles[route.name] ?? titles.home;
    }
  }, [route.name, t, locationKey]);

  const immersive = route.name === 'reveal' || route.name === 'view' || route.name === 'qr';
  /* The creation journey is a single enchanted book, so it gets a wider canvas. */
  const bookMode =
    route.name === 'create' || route.name === 'background' || route.name === 'music';
  /* The royal welcome is the first page of a creation journey. A new journey
     starts it deliberately (`?new=1` from the homepage); a direct visit to the
     book starts it only when the visitor has no royal identity yet. Refreshing
     or moving between chapters never asks again. Recipient cards never do. */
  const editingCard = Boolean(route.query?.get('edit'));
  const startingJourney = route.name === 'create' && route.query?.get('new') === '1' && !editingCard;
  const insideCreation = route.name === 'create' || route.name === 'background' || route.name === 'music';
  const missingIdentity = !profile.title || !profile.name.trim();
  const needsRoyalWelcome = !immersive && (startingJourney || (insideCreation && missingIdentity));

  if (needsRoyalWelcome) {
    const params = new URLSearchParams({ ch: '1' });
    const occasion = route.query?.get('occasion');
    if (occasion) params.set('occasion', occasion);
    return (
      <div className="app app--royal">
        <RoyalGate enterHref={`/create?${params.toString()}`} startFresh={startingJourney} />
      </div>
    );
  }

  const page = (() => {
    switch (route.name) {
      case 'home':
        return <HomePage />;
      case 'create':
        return <CreatePage />;
      case 'background':
        return <BackgroundPage />;
      case 'music':
        return <MusicPage />;
      case 'cards':
        return <MyCardsPage />;
      case 'reminders':
        return <RemindersPage />;
      case 'alerts':
        return <NotificationsPage />;
      case 'reveal':
        return <RevealPage code={route.param} mode="share" />;
      case 'view':
        return <RevealPage code={route.param} mode="owner" />;
      case 'qr':
        return <QrSheetPage id={route.param} />;
      default:
        return (
          <div className="page not-found">
            <Mascot size={140} />
            <h1>{t('reveal.notFound')}</h1>
            <p>{t('reveal.notFoundBody')}</p>
            <a className="button button--primary" href="#/">
              {t('reveal.goHome')}
            </a>
          </div>
        );
    }
  })();

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        {t('a11y.skip')}
      </a>
      <TopBar minimal={immersive} />
      <main
        id="main"
        className={immersive ? 'main main--immersive' : bookMode ? 'main main--book' : 'main'}
        tabIndex={-1}
      >
        {page}
      </main>
      {!immersive ? (
        <footer className="site-footer">
          <div className="site-footer__brand">
            <Mascot size={48} decorative />
            <div>
              <strong>{t('app.brand')}</strong>
              <span>{t('app.tagline')}</span>
            </div>
          </div>
          <p>{t('home.footerTagline')}</p>
        </footer>
      ) : null}
    </div>
  );
}
