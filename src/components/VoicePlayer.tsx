import { useEffect, useRef, useState } from 'react';
import { useT } from '../i18n/useT';
import { Moment } from './Moment';
import { sfx } from '../lib/sfx';

interface VoicePlayerProps {
  src: string;
  label?: string;
  onDelete?: () => void;
  compact?: boolean;
}

export function VoicePlayer({ src, label, onDelete, compact = false }: VoicePlayerProps) {
  const t = useT();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(false);

  useEffect(() => {
    setPlaying(false);
    setProgress(0);
    setError(false);
  }, [src]);

  /* While this player is on the page, the fairy dust stays quiet. */
  useEffect(() => {
    sfx.hold();
    return () => sfx.release();
  }, []);

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      if (playing) {
        audio.pause();
      } else {
        await audio.play();
      }
    } catch {
      setError(true);
    }
  };

  return (
    <div className={`voice ${compact ? 'voice--compact' : ''}`}>
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setProgress(0);
        }}
        onError={() => setError(true)}
        onTimeUpdate={(event) => {
          const el = event.currentTarget;
          setProgress(el.duration ? (el.currentTime / el.duration) * 100 : 0);
        }}
      />
      <button
        type="button"
        className="voice__toggle"
        onClick={() => void toggle()}
        aria-label={playing ? t('create.pause') : t('create.play')}
      >
        <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span>
      </button>
      <div className="voice__body">
        <span className="voice__label">{label ?? t('reveal.voice')}</span>
        <span className="voice__track" aria-hidden="true">
          <span className="voice__fill" style={{ width: `${progress}%` }} />
        </span>
        {error ? <span className="voice__error">{t('error.audio')}</span> : null}
      </div>
      {onDelete ? (
        <button type="button" className="icon-button icon-button--danger" onClick={onDelete} aria-label={t('create.delete')}>
          <Moment name="bin" size="1em" />
        </button>
      ) : null}
    </div>
  );
}
