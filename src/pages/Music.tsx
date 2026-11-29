import { useEffect, useState } from 'react';
import { MagiLine } from '../components/Sparkles';
import { Mascot } from '../components/Mascot';
import { MusicUpload } from '../components/MusicUpload';
import { SoundtrackPicker } from '../components/SoundtrackPicker';
import { TRACKS, trackOf, trackTitle } from '../data/music';
import { useT } from '../i18n/useT';
import { deleteMusic, getMusic, musicBox, putMusic } from '../lib/audio';
import { navigate } from '../lib/share';
import { saveDraft, useMagic } from '../lib/store';

/**
 * THE MUSIC LIBRARY — a page of its own, reached from the storybook.
 *
 * It is deliberately separate from the card editor: the whole shelf of original
 * compositions can be auditioned without touching the card, an uploaded track
 * can be tried, and only the chosen soundtrack goes back onto the card. The
 * card's small note button and the no-autoplay rule are unchanged.
 */
export function MusicPage() {
  const { draft } = useMagic();
  const t = useT();
  const [musicUrl, setMusicUrl] = useState('');
  const [notice, setNotice] = useState('');

  /* The sender's own track, if this card already carries one. */
  useEffect(() => {
    if (!draft?.customMusic) {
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
  }, [draft?.id, draft?.customMusic?.name]);

  /* A preview never follows the visitor out of the music room. */
  useEffect(() => () => musicBox.stop(), []);

  if (!draft) {
    return (
      <div className="page bg-page bg-page--empty">
        <Mascot size={140} />
        <h1>{t('musicPage.title')}</h1>
        <p>{t('bgPage.needCard')}</p>
        <a className="button button--primary button--lg" href="#/create">
          {t('create.next')}
        </a>
      </div>
    );
  }

  const chosen = draft.customMusic
    ? `${draft.customMusic.name} · ${t('music.custom')}`
    : draft.soundtrack !== 'none' && trackOf(draft.soundtrack)
      ? trackTitle(trackOf(draft.soundtrack)!, t)
      : t('musicPage.none');

  const choose = (id: string) => {
    /* The library and the upload are one slot: picking a library track removes
       the uploaded file everywhere it was kept, exactly as the editor does. */
    saveDraft({ ...draft, soundtrack: id, customMusic: null });
    setMusicUrl('');
    void deleteMusic(draft.id);
    setNotice(id === 'none' ? t('musicPage.none') : t('musicPage.selected'));
  };

  const leave = (chapter: number) => {
    saveDraft(draft);
    navigate(`/create?ch=${chapter}`);
  };

  return (
    <div className="page bg-page music-page">
      <header className="bg-page__head">
        <p className="bg-page__kicker">{t('musicPage.kicker')}</p>
        <h1>{t('musicPage.title')}</h1>
        <MagiLine text={t('musicPage.hint')} />
      </header>

      <div className="bg-page__layout">
        <section className="bg-page__gallery" aria-labelledby="music-page-library">
          <div className="bg-page__bar">
            <h2 id="music-page-library">{t('musicPage.gallery')}</h2>
            <span className="fine-print">{t('create.musicCount', { n: TRACKS.length })}</span>
          </div>

          <SoundtrackPicker value={draft.soundtrack} onChange={choose} />

          <section className="music-own" aria-labelledby="music-page-upload">
            <h3 className="chapter__sub" id="music-page-upload">
              {t('music.uploadTitle')}
            </h3>
            <p className="chapter__hint">{t('music.uploadNote')}</p>
            <MusicUpload
              value={draft.customMusic}
              url={musicUrl}
              onPick={(music, blob) => {
                void putMusic(draft.id, blob);
                saveDraft({ ...draft, customMusic: music, soundtrack: 'none' });
                setMusicUrl(URL.createObjectURL(blob));
                setNotice(t('musicPage.selected'));
              }}
              onRemove={() => {
                saveDraft({ ...draft, customMusic: null });
                setMusicUrl('');
                void deleteMusic(draft.id);
                setNotice(t('musicPage.none'));
              }}
            />
          </section>
        </section>

        <aside className="bg-page__aside" aria-label={t('musicPage.selected')}>
          <div className="bg-page__chosen">
            <strong>{t('musicPage.selected')}</strong>
            <span>{chosen}</span>
            <p className="fine-print">{t('musicPage.hint')}</p>
          </div>

          <p className="bg-page__notice" role="status" aria-live="polite">
            {notice}
          </p>

          <div className="bg-page__nav">
            <button type="button" className="button button--ghost" onClick={() => leave(6)}>
              ← {t('musicPage.back')}
            </button>
            <button type="button" className="button button--primary" onClick={() => leave(7)}>
              {t('musicPage.continue')} →
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
