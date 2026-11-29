import { useEffect, useRef, useState } from 'react';
import {
  formatMusicLength,
  MAX_MUSIC_BYTES,
  MAX_MUSIC_SECONDS,
  MUSIC_ACCEPT,
  prepareMusic,
  type MusicError,
} from '../lib/custom-music';
import { useT } from '../i18n/useT';
import type { TKey } from '../i18n/translations';
import type { CardMusic } from '../types';

const ERROR_KEY: Record<MusicError, TKey> = {
  type: 'music.errType',
  size: 'music.errSize',
  long: 'music.errLong',
  read: 'music.errRead',
  store: 'music.errStore',
};

/**
 * The sender's own music: chosen from their device, previewed here, kept with
 * the card. It replaces the library track rather than layering over it, so a
 * card always has exactly one piece of music.
 */
export function MusicUpload({
  value,
  url,
  onPick,
  onRemove,
}: {
  value: CardMusic | null;
  /** Object URL (or backend URL) for previewing the current track. */
  url: string | null;
  onPick: (music: CardMusic, blob: Blob) => void;
  onRemove: () => void;
}) {
  const t = useT();
  const inputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<TKey | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    audio?.pause();
    setPlaying(false);
  }, [url]);

  useEffect(() => {
    if (!url) return undefined;
    const audio = new Audio(url);
    audio.preload = 'metadata';
    const onEnd = () => setPlaying(false);
    audio.addEventListener('ended', onEnd);
    audio.addEventListener('pause', onEnd);
    audioRef.current = audio;
    return () => {
      audio.removeEventListener('ended', onEnd);
      audio.removeEventListener('pause', onEnd);
      audio.pause();
      audioRef.current = null;
    };
  }, [url]);

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      if (audio.paused) {
        await audio.play();
        setPlaying(true);
      } else {
        audio.pause();
        setPlaying(false);
      }
    } catch {
      setError('music.errRead');
      setPlaying(false);
    }
  };

  const take = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setBusy(true);
    const result = await prepareMusic(file);
    setBusy(false);
    if ('error' in result) {
      setError(ERROR_KEY[result.error]);
      return;
    }
    audioRef.current?.pause();
    onPick(result.music, result.blob);
  };

  return (
    <div className="music-upload">
      <input
        ref={inputRef}
        id="card-music-file"
        type="file"
        accept={MUSIC_ACCEPT}
        className="sr-only"
        onChange={(event) => {
          void take(event.target.files?.[0]);
          event.target.value = '';
        }}
      />

      {value ? (
        <div className="music-upload__chosen">
          <span className="music-upload__note" aria-hidden="true">
            ♪
          </span>
          <span className="music-upload__meta">
            <strong>{value.name}</strong>
            <small>
              {t('music.custom')} · {formatMusicLength(value.seconds)}
            </small>
          </span>
          <div className="music-upload__actions">
            {url ? (
              <button type="button" className="mini-button" onClick={() => void toggle()} aria-pressed={playing}>
                {playing ? `❚❚ ${t('create.musicStop')}` : `▶ ${t('create.musicPreview')}`}
              </button>
            ) : null}
            <button type="button" className="mini-button" onClick={() => inputRef.current?.click()}>
              {t('music.uploadReplace')}
            </button>
            <button type="button" className="mini-button mini-button--danger" onClick={onRemove}>
              {t('music.uploadRemove')}
            </button>
          </div>
        </div>
      ) : (
        <div className="music-upload__empty">
          <span className="music-upload__note" aria-hidden="true">
            ♫
          </span>
          <div>
            <strong>{t('music.uploadTitle')}</strong>
            <p>{t('music.uploadNote')}</p>
          </div>
          <button
            type="button"
            className="button button--ghost"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
          >
            {busy ? t('music.uploading') : t('music.uploadChoose')}
          </button>
        </div>
      )}

      <p className="fine-print music-upload__formats">
        {t('music.formats', { mb: Math.round(MAX_MUSIC_BYTES / (1024 * 1024)), min: MAX_MUSIC_SECONDS / 60 })}
      </p>
      <p className="fine-print music-upload__rights">{t('music.permission')}</p>
      {error ? (
        <p className="field__error" role="alert">
          {t(error)}
        </p>
      ) : null}
    </div>
  );
}
