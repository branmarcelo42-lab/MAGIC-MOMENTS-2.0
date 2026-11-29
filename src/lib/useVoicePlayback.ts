import { useCallback, useEffect, useRef, useState } from 'react';
import { musicBox } from './audio';

export interface VoiceDucking {
  /** Lower whatever music is playing under the voice. */
  onDuck?: () => void;
  /** Put the music back exactly as it was. */
  onUnduck?: () => void;
}

/**
 * A tiny player for a card's voice message. It owns one <audio> element, ducks
 * whatever music is playing while the voice speaks, and puts the music back the
 * moment the voice pauses or ends, so the two never fight for the same ear.
 * The card decides what "music" means: the music box or an uploaded track.
 */
export function useVoicePlayback(src: string, ducking: VoiceDucking = {}) {
  const duckRef = useRef(ducking);
  duckRef.current = ducking;
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(false);

  const release = useCallback(() => {
    setPlaying(false);
    setProgress(0);
    if (duckRef.current.onUnduck) duckRef.current.onUnduck();
    else musicBox.unduck();
  }, []);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    release();
  }, [release]);

  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      audio?.pause();
      if (duckRef.current.onUnduck) duckRef.current.onUnduck();
      else musicBox.unduck();
    };
  }, []);

  useEffect(() => {
    stop();
  }, [src, stop]);

  const ensure = () => {
    if (audioRef.current) return audioRef.current;
    const audio = new Audio(src);
    audio.preload = 'metadata';
    audio.addEventListener('play', () => {
      setPlaying(true);
      if (duckRef.current.onDuck) duckRef.current.onDuck();
      else musicBox.duck();
    });
    audio.addEventListener('pause', release);
    audio.addEventListener('ended', release);
    audio.addEventListener('error', () => {
      setError(true);
      release();
    });
    audio.addEventListener('timeupdate', () => {
      setProgress(audio.duration ? (audio.currentTime / audio.duration) * 100 : 0);
    });
    audioRef.current = audio;
    return audio;
  };

  const toggle = useCallback(async () => {
    if (!src) return;
    const audio = ensure();
    try {
      if (!audio.paused) {
        audio.pause();
      } else {
        await audio.play();
      }
    } catch {
      setError(true);
      release();
    }
  }, [src, release]);

  return { playing, progress, error, toggle, stop };
}
