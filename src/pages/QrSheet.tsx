import { useEffect, useState } from 'react';
import { CardArt } from '../components/CardArt';
import { buildPayload, publicCardUrl } from '../lib/share';
import { qrDataUrl } from '../lib/image';
import { findCard } from '../lib/store';
import { useT } from '../i18n/useT';

/** Print-ready QR sheet: one card, one code, one sentence of context. */
export function QrSheetPage({ id }: { id?: string }) {
  const t = useT();
  const card = id ? findCard(id) : undefined;
  const payload = card ? buildPayload(card) : null;
  const [qr, setQr] = useState('');

  const url = payload ? publicCardUrl(payload) : '';

  useEffect(() => {
    if (!url) return undefined;
    let alive = true;
    qrDataUrl(url, 720)
      .then((data) => {
        if (alive) setQr(data);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [url]);

  if (!card || !payload) {
    return (
      <div className="page qr-page">
        <h1>{t('reveal.notFound')}</h1>
        <p>{t('reveal.notFoundBody')}</p>
        <a className="button button--primary" href="#/cards">
          {t('cards.title')}
        </a>
      </div>
    );
  }

  return (
    <div className="page qr-page">
      <div className="qr-sheet">
        <header className="qr-sheet__head">
          <p className="eyebrow">MAGIC MOMENTS</p>
          <h1>{t('share.qrTitle')}</h1>
          <p>{t('share.qrHint')}</p>
        </header>

        <div className="qr-sheet__body">
          <CardArt payload={payload} size="sm" />
          <div className="qr-sheet__code">
            {qr ? <img src={qr} alt={t('share.qrTitle')} width={260} height={260} /> : <span className="qr-sheet__loading">…</span>}
            <p className="qr-sheet__recipient">{payload.r}</p>
            <p className="qr-sheet__sender">{t('reveal.from', { sender: payload.s })}</p>
            <p className="qr-sheet__link">{url}</p>
          </div>
        </div>

        <footer className="qr-sheet__foot">
          <span>{t('app.tagline')}</span>
          <span className="no-print">
            <button type="button" className="button button--primary" onClick={() => window.print()}>
              {t('common.print')}
            </button>
          </span>
        </footer>
      </div>
    </div>
  );
}
