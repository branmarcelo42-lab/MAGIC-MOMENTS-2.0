import { useEffect, useMemo, useState } from 'react';
import { trackCategories, trackSeconds, trackTitle, tracksIn, type TrackCategory } from '../data/music';
import { musicBox } from '../lib/audio';
import { useT } from '../i18n/useT';
import type { TKey } from '../i18n/translations';
import type { SoundtrackId } from '../types';

function formatLength(seconds: number): string {
  const total = Math.max(1, Math.round(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/**
 * The music library, in one place: used by the storybook's mood chapter and by
 * the little note button inside the card. Every row previews, and only the
 * selected row is the card's soundtrack.
 */
export function SoundtrackPicker({
  value,
  onChange,
  onPreviewStop,
}: {
  value: SoundtrackId;
  onChange: (id: SoundtrackId) => void;
  onPreviewStop?: () => void;
}) {
  const t = useT();
  const [category, setCategory] = useState<TrackCategory | 'all'>('all');
  const [playing, setPlaying] = useState<SoundtrackId>(musicBox.playing);
  const library = useMemo(() => tracksIn(category), [category]);

  useEffect(() => musicBox.subscribe((id) => setPlaying(id)), []);

  return (
    <>
      <div className="filter-row music-filter" role="group" aria-label={t('create.musicCategory')}>
        {trackCategories().map((item) => (
          <button
            key={item.id}
            type="button"
            className={`filter ${category === item.id ? 'is-selected' : ''}`}
            aria-pressed={category === item.id}
            onClick={() => setCategory(item.id)}
          >
            {t(item.labelKey)} <small>{item.count}</small>
          </button>
        ))}
      </div>
      <p className="fine-print">{t('create.musicCount', { n: library.length })}</p>

      <ul className="track-list track-list--library">
        <li>
          <button
            type="button"
            className={`track ${value === 'none' ? 'is-selected' : ''}`}
            aria-pressed={value === 'none'}
            onClick={() => {
              musicBox.stop();
              onPreviewStop?.();
              onChange('none');
            }}
          >
            <span className="track__name">{t('create.musicNone')}</span>
          </button>
        </li>
        {library.map((track) => (
          <li key={track.id}>
            <div className={`track ${value === track.id ? 'is-selected' : ''}`}>
              <button
                type="button"
                className="track__select"
                aria-pressed={value === track.id}
                onClick={() => onChange(track.id)}
              >
                <span className="track__name">{trackTitle(track, t)}</span>
                <span className="track__meta">
                  {t(`music.cat.${track.category}` as TKey)} · {formatLength(trackSeconds(track))}
                </span>
              </button>
              <div className="track__actions">
                {value === track.id ? <span className="track__badge">{t('create.musicSelected')}</span> : null}
                <button
                  type="button"
                  className={`mini-button ${playing === track.id ? 'is-playing' : ''}`}
                  onClick={() => musicBox.toggle(track.id)}
                  aria-label={
                    playing === track.id
                      ? `${t('create.musicStop')} — ${trackTitle(track, t)}`
                      : `${t('create.musicPreview')} — ${trackTitle(track, t)}`
                  }
                >
                  {playing === track.id ? `❚❚ ${t('create.musicStop')}` : `▶ ${t('create.musicPreview')}`}
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {value !== 'none' ? (
        <button
          type="button"
          className="link-button"
          onClick={() => {
            musicBox.stop();
            onChange('none');
          }}
        >
          {t('create.musicClear')}
        </button>
      ) : null}
    </>
  );
}
