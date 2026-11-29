/**
 * A minimal MP4 (ISO base media) muxer for the animated card.
 *
 * The browser's own MediaRecorder writes Opus audio inside MP4, which QuickTime
 * and the social platforms do not accept, so the film is encoded with WebCodecs
 * (H.264 + AAC) and written here as a plain, fast-start MP4: ftyp, mdat, moov —
 * one video track and, when the card has a soundtrack, one audio track.
 */

export interface Mp4Sample {
  data: Uint8Array;
  /** Duration in the track's own timescale. */
  duration: number;
  isKey: boolean;
}

export interface Mp4VideoTrack {
  width: number;
  height: number;
  timescale: number;
  samples: Mp4Sample[];
  /** AVCDecoderConfigurationRecord from the encoder. */
  description: Uint8Array;
}

export interface Mp4AudioTrack {
  sampleRate: number;
  channels: number;
  timescale: number;
  samples: Mp4Sample[];
  /** AudioSpecificConfig (AAC) or the Opus header payload. */
  description: Uint8Array;
  /** AAC is what the platforms expect; Opus is the browser fallback. */
  codec: 'aac' | 'opus';
}

export interface Mp4Input {
  video: Mp4VideoTrack;
  audio?: Mp4AudioTrack;
}

class Writer {
  private parts: Uint8Array[] = [];
  private size = 0;

  u8(value: number): this {
    this.parts.push(new Uint8Array([value & 0xff]));
    this.size += 1;
    return this;
  }

  u16(value: number): this {
    const bytes = new Uint8Array(2);
    bytes[0] = (value >> 8) & 0xff;
    bytes[1] = value & 0xff;
    this.parts.push(bytes);
    this.size += 2;
    return this;
  }

  u24(value: number): this {
    const bytes = new Uint8Array(3);
    bytes[0] = (value >> 16) & 0xff;
    bytes[1] = (value >> 8) & 0xff;
    bytes[2] = value & 0xff;
    this.parts.push(bytes);
    this.size += 3;
    return this;
  }

  u32(value: number): this {
    const bytes = new Uint8Array(4);
    bytes[0] = (value >>> 24) & 0xff;
    bytes[1] = (value >>> 16) & 0xff;
    bytes[2] = (value >>> 8) & 0xff;
    bytes[3] = value & 0xff;
    this.parts.push(bytes);
    this.size += 4;
    return this;
  }

  zeros(count: number): this {
    this.parts.push(new Uint8Array(count));
    this.size += count;
    return this;
  }

  bytes(data: Uint8Array): this {
    this.parts.push(data);
    this.size += data.length;
    return this;
  }

  ascii(text: string): this {
    return this.bytes(new TextEncoder().encode(text));
  }

  get length(): number {
    return this.size;
  }

  toBytes(): Uint8Array {
    const out = new Uint8Array(this.size);
    let offset = 0;
    for (const part of this.parts) {
      out.set(part, offset);
      offset += part.length;
    }
    return out;
  }
}

function box(type: string, body: Uint8Array): Uint8Array {
  const header = new Writer().u32(body.length + 8).ascii(type).toBytes();
  const out = new Uint8Array(header.length + body.length);
  out.set(header, 0);
  out.set(body, header.length);
  return out;
}

function fullBox(type: string, version: number, flags: number, body: Uint8Array): Uint8Array {
  const head = new Writer().u8(version).u24(flags).u8(0).toBytes();
  // u8(0) is a spacer that is replaced below: version+flags are exactly 4 bytes.
  const payload = new Uint8Array(4 + body.length);
  payload.set(head.subarray(0, 4), 0);
  payload.set(body, 4);
  return box(type, payload);
}

const MATRIX = [0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000];

function descriptorLength(length: number): number[] {
  const bytes: number[] = [];
  let value = length;
  do {
    bytes.unshift(value & 0x7f);
    value >>= 7;
  } while (value > 0);
  for (let i = 0; i < bytes.length - 1; i += 1) bytes[i] |= 0x80;
  return bytes;
}

function descriptor(tag: number, payload: Uint8Array): Uint8Array {
  const length = descriptorLength(payload.length);
  const out = new Uint8Array(1 + length.length + payload.length);
  out[0] = tag;
  out.set(length, 1);
  out.set(payload, 1 + length.length);
  return out;
}

function esds(track: Mp4AudioTrack): Uint8Array {
  const decoderSpecific = descriptor(0x05, track.description);
  const decoderConfig = descriptor(
    0x04,
    new Writer()
      .u8(0x40) // MPEG-4 audio
      .u8(0x15) // audio stream
      .u24(0)
      .u32(128000)
      .u32(128000)
      .bytes(decoderSpecific)
      .toBytes(),
  );
  const slConfig = descriptor(0x06, new Uint8Array([0x02]));
  const es = descriptor(0x03, new Writer().u16(1).u8(0).bytes(decoderConfig).bytes(slConfig).toBytes());
  return fullBox('esds', 0, 0, es);
}

function avc1(track: Mp4VideoTrack): Uint8Array {
  const body = new Writer()
    .zeros(6)
    .u16(1) // data reference index
    .zeros(16)
    .u16(track.width)
    .u16(track.height)
    .u32(0x00480000)
    .u32(0x00480000)
    .u32(0)
    .u16(1) // frames per sample
    .zeros(32) // compressor name
    .u16(0x0018)
    .u16(0xffff)
    .bytes(box('avcC', track.description))
    .toBytes();
  return box('avc1', body);
}

function audioSampleEntry(track: Mp4AudioTrack): Uint8Array {
  const dops = box(
    'dOps',
    new Writer()
      .u8(0) // version
      .u8(track.channels)
      .u16(312) // pre-skip, the encoder's look-ahead
      .u32(track.sampleRate)
      .u16(0) // output gain
      .u8(0) // channel mapping family
      .toBytes(),
  );
  const config = track.codec === 'aac' ? esds(track) : dops;
  const body = new Writer()
    .zeros(6)
    .u16(1)
    .zeros(8)
    .u16(track.channels)
    .u16(16)
    .u16(0)
    .u16(0)
    .u32(track.sampleRate << 16)
    .bytes(config)
    .toBytes();
  return box(track.codec === 'aac' ? 'mp4a' : 'Opus', body);
}

function stbl(sampleEntry: Uint8Array, samples: Mp4Sample[], offsets: number[]): Uint8Array {
  const stsd = fullBox('stsd', 0, 0, new Writer().u32(1).bytes(sampleEntry).toBytes());

  // One run per distinct duration.
  const runs: { count: number; delta: number }[] = [];
  for (const sample of samples) {
    const last = runs[runs.length - 1];
    if (last && last.delta === sample.duration) last.count += 1;
    else runs.push({ count: 1, delta: sample.duration });
  }
  const sttsBody = new Writer().u32(runs.length);
  for (const run of runs) sttsBody.u32(run.count).u32(run.delta);
  const stts = fullBox('stts', 0, 0, sttsBody.toBytes());

  const stsc = fullBox('stsc', 0, 0, new Writer().u32(1).u32(1).u32(1).u32(1).toBytes());

  const stszBody = new Writer().u32(0).u32(samples.length);
  for (const sample of samples) stszBody.u32(sample.data.length);
  const stsz = fullBox('stsz', 0, 0, stszBody.toBytes());

  const stcoBody = new Writer().u32(offsets.length);
  for (const offset of offsets) stcoBody.u32(offset);
  const stco = fullBox('stco', 0, 0, stcoBody.toBytes());

  return box('stbl', new Writer().bytes(stsd).bytes(stts).bytes(stsc).bytes(stsz).bytes(stco).toBytes());
}

function dinf(): Uint8Array {
  const url = fullBox('url ', 0, 1, new Uint8Array(0));
  const dref = fullBox('dref', 0, 0, new Writer().u32(1).bytes(url).toBytes());
  return box('dinf', dref);
}

function tkhd(trackId: number, duration: number, width: number, height: number, volume: number): Uint8Array {
  const body = new Writer()
    .u32(0) // creation time
    .u32(0) // modification time
    .u32(trackId)
    .u32(0)
    .u32(duration)
    .zeros(8)
    .u16(0) // layer
    .u16(0) // alternate group
    .u16(volume)
    .u16(0)
    .u32(MATRIX[0]).u32(MATRIX[1]).u32(MATRIX[2])
    .u32(MATRIX[3]).u32(MATRIX[4]).u32(MATRIX[5])
    .u32(MATRIX[6]).u32(MATRIX[7]).u32(MATRIX[8])
    .u32(width << 16)
    .u32(height << 16)
    .toBytes();
  return fullBox('tkhd', 0, 3, body);
}

function mdhd(timescale: number, duration: number): Uint8Array {
  return fullBox(
    'mdhd',
    0,
    0,
    new Writer()
      .u32(0)
      .u32(0)
      .u32(timescale)
      .u32(duration)
      .u16(0x55c4) // 'und'
      .u16(0)
      .toBytes(),
  );
}

function hdlr(handler: string, name: string): Uint8Array {
  return fullBox(
    'hdlr',
    0,
    0,
    new Writer().u32(0).ascii(handler).zeros(12).ascii(name).u8(0).toBytes(),
  );
}

function minf(mediaHeader: Uint8Array, table: Uint8Array): Uint8Array {
  return box('minf', new Writer().bytes(mediaHeader).bytes(dinf()).bytes(table).toBytes());
}

export function muxMp4(input: Mp4Input): Uint8Array {
  const { video, audio } = input;
  const videoDuration = video.samples.reduce((sum, sample) => sum + sample.duration, 0);
  const audioDuration = audio ? audio.samples.reduce((sum, sample) => sum + sample.duration, 0) : 0;
  const movieTimescale = 1000;

  const videoSeconds = videoDuration / video.timescale;
  const audioSeconds = audio ? audioDuration / audio.timescale : 0;
  const movieDuration = Math.round(Math.max(videoSeconds, audioSeconds) * movieTimescale);

  const build = (videoOffsets: number[], audioOffsets: number[]): { moov: Uint8Array; mdat: Uint8Array } => {
    /* Sample data, video then audio, so the offsets of one pass are enough. */
    const videoData = video.samples.map((sample) => sample.data);
    const audioData = audio ? audio.samples.map((sample) => sample.data) : [];
    const bodyLength = [...videoData, ...audioData].reduce((sum, data) => sum + data.length, 0);
    const mdat = box('mdat', new Uint8Array(0)); // measure header
    const headerLength = mdat.length;
    const mdatBox = new Uint8Array(headerLength + bodyLength);
    mdatBox.set(new Writer().u32(headerLength + bodyLength).ascii('mdat').toBytes(), 0);
    let cursor = headerLength;
    for (const data of [...videoData, ...audioData]) {
      mdatBox.set(data, cursor);
      cursor += data.length;
    }

    const videoStbl = stbl(avc1(video), video.samples, videoOffsets);
    const videoTrak = box(
      'trak',
      new Writer()
        .bytes(tkhd(1, movieDuration, video.width, video.height, 0))
        .bytes(
          box(
            'mdia',
            new Writer()
              .bytes(mdhd(video.timescale, videoDuration))
              .bytes(hdlr('vide', 'VideoHandler'))
              .bytes(minf(fullBox('vmhd', 0, 1, new Writer().zeros(8).toBytes()), videoStbl))
              .toBytes(),
          ),
        )
        .toBytes(),
    );

    let audioTrak: Uint8Array | null = null;
    if (audio) {
      const audioStbl = stbl(audioSampleEntry(audio), audio.samples, audioOffsets);
      audioTrak = box(
        'trak',
        new Writer()
          .bytes(tkhd(2, movieDuration, 0, 0, 0x0100))
          .bytes(
            box(
              'mdia',
              new Writer()
                .bytes(mdhd(audio.timescale, audioDuration))
                .bytes(hdlr('soun', 'SoundHandler'))
                .bytes(minf(fullBox('smhd', 0, 0, new Writer().zeros(4).toBytes()), audioStbl))
                .toBytes(),
            ),
          )
          .toBytes(),
      );
    }

    const mvhd = fullBox(
      'mvhd',
      0,
      0,
      new Writer()
        .u32(0)
        .u32(0)
        .u32(movieTimescale)
        .u32(movieDuration)
        .u32(0x00010000)
        .u16(0x0100)
        .zeros(10)
        .u32(MATRIX[0]).u32(MATRIX[1]).u32(MATRIX[2])
        .u32(MATRIX[3]).u32(MATRIX[4]).u32(MATRIX[5])
        .u32(MATRIX[6]).u32(MATRIX[7]).u32(MATRIX[8])
        .zeros(24)
        .u32(audio ? 3 : 2)
        .toBytes(),
    );

    const moovBody = new Writer().bytes(mvhd).bytes(videoTrak);
    if (audioTrak) moovBody.bytes(audioTrak);
    const moov = box('moov', moovBody.toBytes());
    return { moov, mdat: mdatBox };
  };

  const ftyp = box('ftyp', new Writer().ascii('isom').u32(512).ascii('isom').ascii('iso2').ascii('avc1').ascii('mp41').toBytes());

  /* Two passes: the first measures the moov so the sample offsets can point at
     the mdat body; offsets are fixed width, so the second moov is the same size.
     The moov sits in front of the mdat, so the file starts playing at once. */
  const first = build(video.samples.map(() => 0), audio ? audio.samples.map(() => 0) : []);
  const dataStart = ftyp.length + first.moov.length + 8;

  const videoOffsets: number[] = [];
  let cursor = dataStart;
  for (const sample of video.samples) {
    videoOffsets.push(cursor);
    cursor += sample.data.length;
  }
  const audioOffsets: number[] = [];
  if (audio) {
    for (const sample of audio.samples) {
      audioOffsets.push(cursor);
      cursor += sample.data.length;
    }
  }

  const second = build(videoOffsets, audioOffsets);
  if (second.moov.length !== first.moov.length) throw new Error('mp4-moov-size-changed');

  const out = new Uint8Array(ftyp.length + second.moov.length + second.mdat.length);
  out.set(ftyp, 0);
  out.set(second.moov, ftyp.length);
  out.set(second.mdat, ftyp.length + second.moov.length);
  return out;
}
