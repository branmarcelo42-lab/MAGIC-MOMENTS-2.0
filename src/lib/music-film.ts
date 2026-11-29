/**
 * The card's soundtrack, rendered offline for the video export.
 *
 * The music in the app is synthesised with the Web Audio API from the note data
 * in `data/music.ts`; this runs the very same instrument engine (`lib/synth`) in
 * an OfflineAudioContext, so the exported film carries the identical
 * arrangement, in sync with the fold, with no audio file to download.
 */
import { trackOf } from '../data/music';
import { createMix, loopSeconds, scheduleTrack } from './synth';
import type { SoundtrackId } from '../types';

/** Renders `seconds` of the soundtrack as stereo PCM, or null if it has none. */
export async function renderSoundtrack(
  id: SoundtrackId,
  seconds: number,
  sampleRate = 48000,
): Promise<AudioBuffer | null> {
  if (id === 'none') return null;
  const track = trackOf(id);
  if (!track) return null;
  if (typeof window === 'undefined') return null;

  const Ctor =
    window.OfflineAudioContext ??
    (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext })
      .webkitOfflineAudioContext;
  if (!Ctor) return null;

  const length = Math.max(1, Math.ceil(seconds * sampleRate));
  const ctx = new Ctor(2, length, sampleRate) as OfflineAudioContext;

  const master = ctx.createGain();
  master.gain.value = 0.8;
  master.connect(ctx.destination);
  const mix = createMix(ctx, master);

  const loop = Math.max(1, loopSeconds(track));
  let offset = 0.05;
  let guard = 0;
  while (offset < seconds && guard < 40) {
    scheduleTrack(ctx, track, mix, offset);
    offset += loop;
    guard += 1;
  }

  return ctx.startRendering();
}
