import { useT } from '../i18n/useT';

export interface CardVoiceControl {
  /** True while the recording is speaking. */
  playing: boolean;
  onToggle: () => void;
  /** 0-100, drives the soft progress ring on the button. */
  progress?: number;
  seconds?: number;
  /** True while the sender is recording into this card. */
  recording?: boolean;
}

export interface CardMusicControl {
  playing: boolean;
  onToggle: () => void;
  /** The uploaded track's name, when the card carries its own music. */
  label?: string;
}

/**
 * The card's two pieces of audio jewellery. The microphone sits beside the
 * message; the music note is pinned in the card's bottom-left corner. Neither
 * is a player — no timeline, no bar, no panel: one tap plays, one tap pauses.
 */
export function CardAudio({
  voice,
  music,
  className = '',
}: {
  voice?: CardVoiceControl | null;
  music?: CardMusicControl | null;
  className?: string;
}) {
  const t = useT();

  return (
    <>
      {voice ? (
        <div className={`card-audio ${className}`} role="group" aria-label={t('card.voice')}>
          <button
            type="button"
            className={`card-audio__button ${voice.playing ? 'is-playing' : ''} ${voice.recording ? 'is-recording' : ''}`}
            onClick={(event) => {
              /* The card's inside page closes on any tap; the jewels are controls,
                 not a tap on the page. */
              event.stopPropagation();
              voice.onToggle();
            }}
            aria-pressed={voice.playing}
            aria-label={voice.recording ? t('create.stop') : voice.playing ? t('create.pause') : t('card.playVoice')}
            title={voice.recording ? t('create.stop') : t('card.voice')}
          >
            <span className="card-audio__wave" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <MicGlyph />
            {typeof voice.progress === 'number' && voice.progress > 0 ? (
              <span
                className="card-audio__ring"
                style={{ ['--voice-progress' as string]: `${voice.progress}` }}
                aria-hidden="true"
              />
            ) : null}
          </button>
        </div>
      ) : null}

      {music ? (
        <span className="card-audio__corner">
          <button
            type="button"
            className={`card-audio__button card-audio__button--note ${music.playing ? 'is-playing' : ''}`}
            onClick={(event) => {
              event.stopPropagation();
              music.onToggle();
            }}
            aria-pressed={music.playing}
            aria-label={music.playing ? t('create.musicStop') : t('card.playMusic')}
            title={music.label || (music.playing ? t('create.musicStop') : t('card.playMusic'))}
          >
            <span className="card-audio__bars" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <NoteGlyph />
          </button>
        </span>
      ) : null}
    </>
  );
}

/** A slim microphone, drawn to sit inside a 30px jewel. */
function MicGlyph() {
  return (
    <svg className="card-audio__glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="9" y="3.4" width="6" height="10.4" rx="3" fill="currentColor" opacity="0.9" />
      <path d="M6.4 11.2a5.6 5.6 0 0 0 11.2 0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M12 16.9V20" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M9 20.3h6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

/** A quaver, the card's music note. */
function NoteGlyph() {
  return (
    <svg className="card-audio__glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M15.6 4.6v9.1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M15.6 4.6c2 .5 3.3 1.4 3.6 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <ellipse cx="12.6" cy="15.4" rx="3.1" ry="2.5" transform="rotate(-18 12.6 15.4)" fill="currentColor" />
    </svg>
  );
}
