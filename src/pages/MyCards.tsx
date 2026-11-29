import { useEffect, useRef, useState } from 'react';
import { CardArt } from '../components/CardArt';
import { ConfirmDialog, Modal, useToast } from '../components/Modal';
import { SharePanel } from '../components/SharePanel';
import { Mascot } from '../components/Mascot';
import { Moment } from '../components/Moment';
import { REACTION_MOMENT } from '../data/moments';
import { OCCASION_META } from '../data/templates';
import { REACTIONS, type Card } from '../types';
import { buildPayload, copyText, publicCardUrl } from '../lib/share';
import { deleteCard, exportBackup, findCard, importBackup, useMagic } from '../lib/store';
import { deleteRemoteCard, ensurePublished, syncRemoteCards } from '../lib/api';
import { downloadBlob, renderCardImage, safeFileName } from '../lib/image';
import { formatDate, useT } from '../i18n/useT';

export function MyCardsPage() {
  const t = useT();
  const { cards } = useMagic();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [sharing, setSharing] = useState<Card | null>(null);
  const [deleting, setDeleting] = useState<Card | null>(null);
  const [busy, setBusy] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  /* Publish cards made before the backend existed, then pull cross-device
     opens/reactions back into My Cards and Magic Alerts. */
  useEffect(() => {
    void syncRemoteCards();
  }, []);

  const filtered = cards.filter((card) => {
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return (
      card.recipient.toLowerCase().includes(needle) ||
      card.message.toLowerCase().includes(needle) ||
      t(`create.occasion.${card.occasion}`).toLowerCase().includes(needle)
    );
  });

  const onDownload = async (card: Card) => {
    setBusy(card.id);
    try {
      const blob = await renderCardImage(buildPayload(card), 'card');
      downloadBlob(blob, `${safeFileName(card.recipient)}-magic-moments.png`);
      toast.show(t('share.downloadDone'));
    } catch {
      toast.show(t('error.generic'));
    } finally {
      setBusy('');
    }
  };

  const onCopy = async (card: Card) => {
    setBusy(card.id);
    try {
      const ready = await ensurePublished(card);
      const ok = await copyText(publicCardUrl(buildPayload(ready)));
      toast.show(ok ? t('share.copied') : t('error.generic'));
    } catch {
      toast.show(t('create.publishError'));
    } finally {
      setBusy('');
    }
  };

  const openShare = async (card: Card) => {
    setBusy(card.id);
    try {
      const ready = await ensurePublished(card);
      setSharing(findCard(ready.id) ?? ready);
    } catch {
      toast.show(t('create.publishError'));
    } finally {
      setBusy('');
    }
  };

  const onExport = () => {
    downloadBlob(new Blob([exportBackup()], { type: 'application/json' }), 'magic-moments-backup.json');
    toast.show(t('common.download'));
  };

  const onRestore = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    toast.show(importBackup(text) ? t('common.save') : t('error.generic'));
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="page cards-page">
      <header className="page__head">
        <div>
          <p className="eyebrow">{t('app.brand')}</p>
          <h1>{t('cards.title')}</h1>
        </div>
        <a className="button button--primary" href="#/create">
          + {t('cards.newCard')}
        </a>
      </header>

      {cards.length === 0 ? (
        <div className="empty">
          <Mascot size={150} decorative />
          <h2>{t('cards.empty')}</h2>
          <p>{t('cards.emptyBody')}</p>
          <a className="button button--primary button--lg" href="#/create">
            {t('cards.newCard')}
          </a>
        </div>
      ) : (
        <>
          <div className="toolbar">
            <label className="search">
              <span className="sr-only">{t('cards.search')}</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('cards.search')}
              />
            </label>
            <span className="toolbar__count">
              {filtered.length} · {t('cards.title')}
            </span>
          </div>

          {filtered.length === 0 ? (
            <p className="empty-inline">{t('cards.emptyFiltered')}</p>
          ) : (
            <ul className="card-grid">
              {filtered.map((card) => (
                <li className="card-tile" key={card.id}>
                  <a className="card-tile__art" href={`#/v/${card.id}`} aria-label={`${t('cards.preview')}: ${card.recipient}`}>
                    <CardArt payload={buildPayload(card)} size="sm" hasVoice={card.hasVoice} />
                  </a>

                  <div className="card-tile__body">
                    <p className="card-tile__title">
                      <Moment name={OCCASION_META[card.occasion].moment} size="1em" /> {card.recipient}
                    </p>
                    <p className="card-meta">
                      {t(`create.occasion.${card.occasion}`)} · {t('cards.opened', { n: card.openedCount })} ·{' '}
                      {t('cards.updated', { date: formatDate(card.updatedAt, card.language) })}
                    </p>
                    <div className="tag-row">
                      {card.hasVoice ? <span className="tag"><Moment name="mic" size="0.9em" /> {t('cards.voiceBadge')}</span> : null}
                      {card.soundtrack !== 'none' ? <span className="tag"><Moment name="note" size="0.9em" /> {t('cards.musicBadge')}</span> : null}
                    </div>

                    {REACTIONS.some((reaction) => card.reactions[reaction] > 0) ? (
                      <ul className="reaction-chips">
                        {REACTIONS.filter((reaction) => card.reactions[reaction] > 0).map((reaction) => (
                          <li key={reaction}>
                            <Moment name={REACTION_MOMENT[reaction]} size="1em" />{' '}
                            {card.reactions[reaction]}
                            <span className="sr-only">{t(`reaction.${reaction}`)}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    <div className="card-tile__actions">
                      <a className="mini-button" href={`#/create?edit=${card.id}&ch=3`}>
                        {t('cards.edit')}
                      </a>
                      <a className="mini-button" href={`#/v/${card.id}`}>
                        {t('cards.preview')}
                      </a>
                      <button
                        type="button"
                        className="mini-button"
                        onClick={() => void openShare(card)}
                        disabled={busy === card.id}
                      >
                        {t('cards.share')}
                      </button>
                      <button
                        type="button"
                        className="mini-button"
                        onClick={() => void onCopy(card)}
                        disabled={busy === card.id}
                      >
                        {t('cards.copyLink')}
                      </button>
                      <button
                        type="button"
                        className="mini-button"
                        onClick={() => void onDownload(card)}
                        disabled={busy === card.id}
                      >
                        {t('cards.download')}
                      </button>
                      <button type="button" className="mini-button mini-button--danger" onClick={() => setDeleting(card)}>
                        {t('cards.delete')}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <footer className="backup">
            <button type="button" className="link-button" onClick={onExport}>
              {t('common.download')} · backup
            </button>
            <button type="button" className="link-button" onClick={() => fileRef.current?.click()}>
              restore backup
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              hidden
              onChange={(event) => void onRestore(event.target.files?.[0])}
            />
          </footer>
        </>
      )}

      <Modal open={Boolean(sharing)} onClose={() => setSharing(null)} title={t('share.title')} wide>
        {sharing ? <SharePanel payload={buildPayload(findCard(sharing.id) ?? sharing)} /> : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={t('cards.delete')}
        message={t('cards.deleteConfirm')}
        confirmLabel={t('cards.deleteYes')}
        cancelLabel={t('cards.deleteNo')}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) {
            void deleteRemoteCard(deleting);
            deleteCard(deleting.id);
          }
          setDeleting(null);
        }}
      />

      <p className="toast" role="status" aria-live="polite">
        {toast.message}
      </p>
    </div>
  );
}
