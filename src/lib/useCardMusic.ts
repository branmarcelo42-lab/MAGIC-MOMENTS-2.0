import { useCallback, useEffect, useRef, useState } from 'react';
import { musicBox } from './audio';
import type { SoundtrackId } from '../types';

const DUCK = 0.22;

/**
 * One controller for whatever music the card owns: a library soundtrack from
 * the music box, or a file the sender uploaded. The note jewel only ever needs
 * play / pause / resume; volume and ducking stay behind it.
 */
export function useCardMusic({
  soundtrack,
  src,
  initialVolume = 65,
}: {
  soundtrack: SoundtrackId;
  /** Object URL or backend URL for uploaded music. */
  src?: string | null;
  initialVolume?: number;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const duckedRef = useRef(false);
  const volumeRef = useRef(initialVolume);
  const [volume, setVolumeState] = useState(initialVolume);
  const [playing, setPlaying] = useState(musicBox.playing === soundtrack && soundtrack !== 'none');

  const usingUpload = Boolean(src);

  /* The music box is a singleton; mirror whichever track it is playing, but
     never let it overwrite an uploaded file's own play state. */
  useEffect(
    () =>
      musicBox.subscribe((id) => {
        if (audioRef.current) return;
        setPlaying(id !== 'none');
      }),
    [],
  );

  const applyVolume = useCallback((next: number) => {
    volumeRef.current = next;
    const audio = audioRef.current;
    if (audio) {
      audio.volume = Math.min(1, Math.max(0, (next / 100) * (duckedRef.current ? DUCK : 1)));
    } else {
      musicBox.setVolume(next / 100);
    }
  }, []);

  /* A new file (or a new card) starts from silence, never by itself. */
  useEffect(() => {
    if (!src) return undefined;
    const audio = new Audio(src);
    audio.preload = 'metadata';
    audio.loop = true;
    audio.volume = Math.min(1, Math.max(0, (volumeRef.current / 100) * (duckedRef.current ? DUCK : 1)));
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onError = () => setPlaying(false);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('error', onError);
    audioRef.current = audio;
    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('error', onError);
      audio.pause();
      audioRef.current = null;
      setPlaying(false);
    };
  }, [src]);

  useEffect(() => () => musicBox.stop(), []);

  const duck = useCallback(() => {
    duckedRef.current = true;
    const audio = audioRef.current;
    if (audio) {
      audio.volume = Math.min(1, Math.max(0, (volumeRef.current / 100) * DUCK));
    } else {
      musicBox.duck();
    }
  }, []);

  const unduck = useCallback(() => {
    duckedRef.current = false;
    const audio = audioRef.current;
    if (audio) {
      audio.volume = Math.min(1, Math.max(0, volumeRef.current / 100));
    } else {
      musicBox.unduck();
    }
  }, []);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    musicBox.stop();
    setPlaying(false);
    unduck();
  }, [unduck]);

  const toggle = useCallback(async () => {
    const audio = audioRef.current;
    if (audio) {
      try {
        if (audio.paused) await audio.play();
        else audio.pause();
      } catch {
        setPlaying(false);
      }
      return;
    }
    if (soundtrack === 'none') return;
    if (musicBox.playing === soundtrack) musicBox.stop();
    else {
      musicBox.setVolume(volumeRef.current / 100);
      musicBox.play(soundtrack);
    }
  }, [soundtrack]);

  const setVolume = useCallback(
    (next: number) => {
      setVolumeState(next);
      applyVolume(next);
    },
    [applyVolume],
  );

  return {
    playing,
    toggle,
    stop,
    volume,
    setVolume,
    duck,
    unduck,
    /** True when the card is playing the sender's own file. */
    usingUpload,
    enabled: Boolean(src) || soundtrack !== 'none',
  };
}
