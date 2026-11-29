/**
 * Encodes the card film as an MP4 with H.264 video and AAC audio, using the
 * browser's WebCodecs encoders and the muxer in `mp4.ts`.
 *
 * This is deliberately not MediaRecorder: Chromium's MediaRecorder writes Opus
 * inside MP4, which QuickTime, Instagram and Facebook reject. Encoding frame by
 * frame is also faster than real time and never drops a frame because the tab
 * hiccuped.
 */
import type { Film } from './card-film';
import { muxMp4, type Mp4AudioTrack, type Mp4Sample, type Mp4VideoTrack } from './mp4';

export const VIDEO_FPS = 30;

export interface EncodeResult {
  bytes: Uint8Array;
  hasAudio: boolean;
  audioCodec: 'aac' | 'opus' | null;
  seconds: number;
}

export function canEncodeMp4(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof VideoEncoder !== 'undefined' &&
    typeof VideoFrame !== 'undefined'
  );
}

interface VideoConfig extends VideoEncoderConfig {
  avc?: { format: 'avc' | 'annexb' };
}

const VIDEO_CANDIDATES: VideoConfig[] = [
  { codec: 'avc1.4D401F', bitrate: 6_500_000, framerate: VIDEO_FPS, width: 1080, height: 1350, avc: { format: 'avc' } },
  { codec: 'avc1.42E01E', bitrate: 5_500_000, framerate: VIDEO_FPS, width: 1080, height: 1350, avc: { format: 'avc' } },
  { codec: 'avc1.640028', bitrate: 6_500_000, framerate: VIDEO_FPS, width: 1080, height: 1350, avc: { format: 'avc' } },
];

async function pickVideoConfig(film: Film): Promise<VideoConfig | null> {
  for (const candidate of VIDEO_CANDIDATES) {
    const config: VideoConfig = { ...candidate, width: film.width, height: film.height };
    try {
      const support = await VideoEncoder.isConfigSupported(config);
      if (support.supported) return config;
    } catch {
      /* try the next profile */
    }
  }
  return null;
}

/* AAC-LC AudioSpecificConfig, used when the encoder does not hand one back. */
const SAMPLE_RATES = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];

function aacConfig(sampleRate: number, channels: number): Uint8Array {
  const index = Math.max(0, SAMPLE_RATES.indexOf(sampleRate));
  const value = (2 << 11) | (index << 7) | (Math.min(7, Math.max(1, channels)) << 3);
  return new Uint8Array([(value >> 8) & 0xff, value & 0xff]);
}

/** Splits an AudioBuffer into planar 1024-frame AAC blocks. */
function audioFrames(buffer: AudioBuffer, blockSize = 1024): { data: Float32Array<ArrayBuffer>; frames: number }[] {
  const channels = Math.min(2, buffer.numberOfChannels);
  const total = buffer.length;
  const blocks: { data: Float32Array<ArrayBuffer>; frames: number }[] = [];
  for (let start = 0; start < total; start += blockSize) {
    const frames = Math.min(blockSize, total - start);
    const data = new Float32Array(frames * channels);
    for (let channel = 0; channel < channels; channel += 1) {
      const source = buffer.getChannelData(Math.min(channel, buffer.numberOfChannels - 1));
      data.set(source.subarray(start, start + frames), channel * frames);
    }
    blocks.push({ data, frames });
  }
  return blocks;
}

export async function encodeFilmMp4(
  film: Film,
  music: AudioBuffer | null,
  onProgress?: (value: number) => void,
): Promise<EncodeResult> {
  if (!canEncodeMp4()) throw new Error('webcodecs-unsupported');

  const config = await pickVideoConfig(film);
  if (!config) throw new Error('h264-unsupported');

  const frameCount = Math.max(1, Math.round(film.duration * VIDEO_FPS));
  const videoSamples: Mp4Sample[] = [];
  let description: Uint8Array | null = null;
  let sequential = 0;
  let failure: unknown = null;

  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      const config = meta?.decoderConfig;
      if (!description && config?.description) {
        const source = config.description;
        description = source instanceof Uint8Array ? source.slice() : new Uint8Array(source as ArrayBuffer);
      }
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      videoSamples.push({ data, duration: 1000, isKey: chunk.type === 'key' });
    },
    error: (error) => {
      failure = error;
    },
  });
  encoder.configure(config);

  for (let frame = 0; frame < frameCount; frame += 1) {
    if (failure) break;
    film.draw(frame / VIDEO_FPS);
    const videoFrame = new VideoFrame(film.canvas, {
      timestamp: Math.round((frame * 1_000_000) / VIDEO_FPS),
      duration: Math.round(1_000_000 / VIDEO_FPS),
    });
    encoder.encode(videoFrame, { keyFrame: frame % (VIDEO_FPS * 2) === 0 });
    videoFrame.close();
    sequential = frame;
    /* Let the encoder breathe so a long film never blocks the page. */
    if (encoder.encodeQueueSize > 8 || frame % 6 === 0) {
      await new Promise((resolve) => window.setTimeout(resolve, 0));
    }
    onProgress?.(((frame + 1) / frameCount) * 0.9);
  }

  await encoder.flush();
  encoder.close();
  if (failure) throw failure;
  if (!description || !videoSamples.length) throw new Error('video-encode-failed');

  const video: Mp4VideoTrack = {
    width: film.width,
    height: film.height,
    timescale: VIDEO_FPS * 1000,
    samples: videoSamples,
    description,
  };

  let audio: Mp4AudioTrack | undefined;
  if (music && typeof AudioEncoder !== 'undefined') {
    /* AAC is the codec every platform wants; browsers without an AAC encoder
       (Chromium on Linux and Windows) still carry the soundtrack as Opus, and
       the panel says so. */
    const attempts: { codec: 'aac' | 'opus'; config: AudioEncoderConfig; block: number }[] = [
      {
        codec: 'aac',
        block: 1024,
        config: {
          codec: 'mp4a.40.2',
          sampleRate: music.sampleRate,
          numberOfChannels: Math.min(2, music.numberOfChannels),
          bitrate: 128_000,
        },
      },
      {
        codec: 'opus',
        block: 960,
        config: {
          codec: 'opus',
          sampleRate: music.sampleRate,
          numberOfChannels: Math.min(2, music.numberOfChannels),
          bitrate: 128_000,
        },
      },
    ];

    for (const attempt of attempts) {
      try {
        const support = await AudioEncoder.isConfigSupported(attempt.config);
        if (!support.supported) continue;

        const samples: Mp4Sample[] = [];
        let audioDescription: Uint8Array | null = null;
        let failed = false;
        const audioEncoder = new AudioEncoder({
          output: (chunk, meta) => {
            const config = meta?.decoderConfig;
            if (!audioDescription && config?.description) {
              const source = config.description;
              audioDescription = source instanceof Uint8Array ? source.slice() : new Uint8Array(source as ArrayBuffer);
            }
            const data = new Uint8Array(chunk.byteLength);
            chunk.copyTo(data);
            const duration = chunk.duration
              ? Math.round((chunk.duration / 1_000_000) * music.sampleRate)
              : attempt.block;
            samples.push({ data, duration, isKey: true });
          },
          error: () => {
            failed = true;
          },
        });
        audioEncoder.configure(attempt.config);

        const blocks = audioFrames(music, attempt.block);
        for (let index = 0; index < blocks.length && !failed; index += 1) {
          const block = blocks[index];
          if (audioEncoder.state !== 'configured') {
            failed = true;
            break;
          }
          const audioData = new AudioData({
            format: 'f32-planar',
            sampleRate: music.sampleRate,
            numberOfFrames: block.frames,
            numberOfChannels: Math.min(2, music.numberOfChannels),
            timestamp: Math.round((index * attempt.block * 1_000_000) / music.sampleRate),
            data: block.data,
          });
          audioEncoder.encode(audioData);
          audioData.close();
          if (audioEncoder.encodeQueueSize > 24) await new Promise((resolve) => window.setTimeout(resolve, 0));
        }
        if (!failed && audioEncoder.state === 'configured') await audioEncoder.flush();
        if (audioEncoder.state !== 'closed') audioEncoder.close();

        if (samples.length) {
          const channels = Math.min(2, music.numberOfChannels);
          audio = {
            sampleRate: music.sampleRate,
            channels,
            timescale: music.sampleRate,
            samples,
            description:
              attempt.codec === 'aac'
                ? audioDescription ?? aacConfig(music.sampleRate, channels)
                : new Uint8Array(0),
            codec: attempt.codec,
          };
          break;
        }
      } catch {
        /* try the next codec */
      }
    }
    onProgress?.(0.95);
  }

  const bytes = muxMp4({ video, audio });
  onProgress?.(1);
  void sequential;
  return {
    bytes,
    hasAudio: Boolean(audio),
    audioCodec: audio ? audio.codec : null,
    seconds: film.duration,
  };
}
