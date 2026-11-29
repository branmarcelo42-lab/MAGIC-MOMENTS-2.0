import { useEffect, useMemo, useState } from 'react';
import { qrDataUrl, downloadBlob, renderCardImage, safeFileName, type ImageFormat } from '../lib/image';
import { filmSupport, renderCardGif, renderCardVideo, type FilmProgress } from '../lib/card-film';
import { copyText, publicCardUrl, SHARE_TARGETS, qrSheetUrl } from '../lib/share';
import type { SharePayload } from '../types';
import { useT } from '../i18n/useT';
import { Moment } from './Moment';

export function SharePanel({ payload }: { payload: SharePayload }) {
  const t = useT(payload.l);
  const [qr, setQr] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');
  const [progress, setProgress] = useState<FilmProgress | null>(null);
  const [audioCodec, setAudioCodec] = useState<'aac' | 'opus' | null>(null);

  const support = useMemo(() => filmSupport(), []);
  const url = publicCardUrl(payload);
  const message = t('reveal.from', { sender: payload.s || 'MAGIC MOMENTS' });
  const hasMusic = payload.st !== 'none';

  useEffect(() => {
    let alive = true;
    qrDataUrl(url, 520)
      .then((data) => {
        if (alive) setQr(data);
      })
      .catch(() => {
        if (alive) setQr('');
      });
    return () => {
      alive = false;
    };
  }, [url]);

  const flash = (text: string) => {
    setNote(text);
    window.setTimeout(() => setNote(''), 4200);
  };

  const onCopy = async () => {
    const ok = await copyText(url);
    flash(ok ? t('share.copied') : t('error.generic'));
  };

  const onDownload = async (format: ImageFormat) => {
    setBusy(format);
    try {
      const blob = await renderCardImage(payload, format);
      downloadBlob(blob, `${safeFileName(payload.r)}-${format}.png`);
      flash(t('share.downloadDone'));
    } catch {
      flash(t('error.generic'));
    } finally {
      setBusy('');
    }
  };

  const onVideo = async () => {
    if (busy) return;
    setBusy('video');
    setProgress({ stage: 'prepare', value: 0 });
    try {
      const result = await renderCardVideo(payload, {
        music: hasMusic,
        onProgress: setProgress,
      });
      downloadBlob(result.blob, `${safeFileName(payload.r)}-animated.${result.extension}`);
      setAudioCodec(result.audioCodec ?? null);
      flash(result.extension === 'mp4' ? t('share.filmDone') : t('share.filmWebm'));
    } catch {
      flash(t('share.filmFailed'));
    } finally {
      setBusy('');
      setProgress(null);
    }
  };

  const onGif = async () => {
    if (busy) return;
    setBusy('gif');
    setProgress({ stage: 'prepare', value: 0 });
    try {
      const blob = await renderCardGif(payload, { onProgress: setProgress });
      downloadBlob(blob, `${safeFileName(payload.r)}-animated.gif`);
      flash(t('share.filmDone'));
    } catch {
      flash(t('share.filmFailed'));
    } finally {
      setBusy('');
      setProgress(null);
    }
  };

  const onNativeShare = async () => {
    try {
      await navigator.share({ title: t('share.nativeTitle'), text: message, url });
    } catch {
      /* the user dismissed the sheet */
    }
  };

  const onQrDownload = () => {
    if (!qr) return;
    const anchor = document.createElement('a');
    anchor.href = qr;
    anchor.download = `${safeFileName(payload.r)}-qr.png`;
    anchor.click();
  };

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const percent = progress ? Math.round(progress.value * 100) : 0;
  const progressLabel = progress
    ? progress.stage === 'prepare'
      ? t('share.filmPreparing')
      : progress.stage === 'gif'
        ? t('share.filmEncoding', { n: percent })
        : t('share.filmRendering', { n: percent })
    : '';

  return (
    <div className="share">
      <div className="share__link">
        <label htmlFor="share-link">{t('share.linkLabel')}</label>
        <div className="share__link-row">
          <input id="share-link" readOnly value={url} onFocus={(event) => event.currentTarget.select()} />
          <button type="button" className="button button--primary" onClick={onCopy}>
            {t('share.copy')}
          </button>
        </div>
        <p className="share__hint">{t('share.linkNote')}</p>
      </div>

      <section className="share__section share__film">
        <h3>{t('share.filmTitle')}</h3>
        <p className="share__hint">{t('share.filmHint')}</p>
        <div className="share__downloads">
          <button
            type="button"
            className="button button--primary"
            onClick={() => void onVideo()}
            disabled={!support.ok || busy !== ''}
          >
            {busy === 'video' ? t('share.filmRendering', { n: percent }) : t('share.downloadAnimated')}
          </button>
          <button
            type="button"
            className="button button--ghost"
            onClick={() => void onGif()}
            disabled={!support.ok || busy !== ''}
          >
            {busy === 'gif' ? t('share.filmEncoding', { n: percent }) : t('share.downloadGif')}
          </button>
          <button
            type="button"
            className="button button--ghost"
            onClick={() => void onDownload('card')}
            disabled={busy === 'card'}
          >
            {t('share.downloadStatic')}
          </button>
        </div>

        {progress ? (
          <div
            className="share__progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-label={t('share.filmTitle')}
          >
            <span style={{ width: `${Math.max(4, percent)}%` }} />
          </div>
        ) : null}

        <p className="share__hint" role="status" aria-live="polite">
          {progress ? progressLabel : hasMusic ? t('share.filmMusic') : t('share.filmSilent')}
        </p>
        {busy === 'video' ? <p className="share__hint">{t('share.filmKeepOpen')}</p> : null}
        {audioCodec === 'opus' ? <p className="share__hint share__hint--warn">{t('share.filmOpus')}</p> : null}
        {!support.ok ? <p className="share__hint share__hint--warn">{t('share.filmUnsupported')}</p> : null}
        {support.ok && !support.mp4 ? <p className="share__hint share__hint--warn">{t('share.filmWebm')}</p> : null}
      </section>

      <div className="share__grid">
        {SHARE_TARGETS.map((target) => (
          <a
            key={target.id}
            className={`share__pill share__pill--${target.id}`}
            href={target.href(url, message)}
            target="_blank"
            rel="noreferrer noopener"
          >
            <span className="share__pill-glyph" aria-hidden="true">
              <Moment name={target.id === 'whatsapp' ? 'chat' : target.id === 'messenger' ? 'letter' : 'book'} size="1em" />
            </span>
            {target.id === 'whatsapp' ? t('share.whatsapp') : target.id === 'messenger' ? t('share.messenger') : t('share.facebook')}
          </a>
        ))}
        {/* Instagram has no web composer that accepts a link, so the Story pill
            hands over the animation itself, ready for the Stories camera roll. */}
        <button type="button" className="share__pill share__pill--instagram" onClick={() => void onVideo()} disabled={!support.ok || busy !== ''}>
          <span className="share__pill-glyph" aria-hidden="true">
            <Moment name="camera" size="1em" />
          </span>
          {t('share.instagramStory')}
        </button>
        <button type="button" className="share__pill share__pill--instagram" onClick={() => void onDownload('story')}>
          <span className="share__pill-glyph" aria-hidden="true">
            <Moment name="image" size="1em" />
          </span>
          {t('share.instagramFeed')}
        </button>
        {canNativeShare ? (
          <button type="button" className="share__pill" onClick={() => void onNativeShare()}>
            <span className="share__pill-glyph" aria-hidden="true">
              <Moment name="upload" size="1em" />
            </span>
            {t('share.nativeTitle')}
          </button>
        ) : null}
      </div>

      <section className="share__section share__platforms">
        <h3>{t('share.platformTitle')}</h3>
        <ul>
          <li>
            <strong>Instagram</strong> {t('share.platformInstagram')}
          </li>
          <li>
            <strong>Facebook</strong> {t('share.platformFacebook')}
          </li>
          <li>
            <strong>WhatsApp</strong> {t('share.platformWhatsapp')}
          </li>
          <li>
            <strong>Messenger</strong> {t('share.platformMessenger')}
          </li>
        </ul>
        <p className="share__hint">{t('share.platformLink')}</p>
      </section>

      <section className="share__section">
        <h3>{t('share.download')}</h3>
        <div className="share__downloads">
          <button type="button" className="button button--ghost" onClick={() => void onDownload('card')} disabled={busy === 'card'}>
            {t('share.downloadCard')}
          </button>
          <button type="button" className="button button--ghost" onClick={() => void onDownload('feed')} disabled={busy === 'feed'}>
            {t('share.downloadFeed')}
          </button>
          <button type="button" className="button button--ghost" onClick={() => void onDownload('story')} disabled={busy === 'story'}>
            {t('share.downloadStory')}
          </button>
        </div>
      </section>

      <section className="share__section share__qr">
        <div>
          <h3>{t('share.qrTitle')}</h3>
          <p className="share__hint">{t('share.qrHint')}</p>
          <div className="share__downloads">
            <button type="button" className="button button--ghost" onClick={onQrDownload} disabled={!qr}>
              {t('share.qrDownload')}
            </button>
            <a className="button button--ghost" href={qrSheetUrl(payload.id)} target="_blank" rel="noreferrer">
              {t('share.qrPrint')}
            </a>
          </div>
        </div>
        {qr ? <img className="share__qr-image" src={qr} alt={t('share.qrTitle')} width={168} height={168} /> : null}
      </section>

      <p className="share__status" role="status" aria-live="polite">
        {note}
      </p>
    </div>
  );
}
