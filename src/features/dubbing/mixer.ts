import { SAMPLE_RATE } from './media';

export interface MixInput {
  /** Already aligned to the clip (see alignTake). */
  voice: Float32Array<ArrayBuffer>;
  backing: AudioBuffer;
  /** The other person's recording, in a remote duet. */
  partner?: AudioBuffer | null;
  partnerLevel?: number;
  voiceLevel: number;
  backingLevel: number;
  durationMs: number;
}

export function voiceToBuffer(voice: Float32Array<ArrayBuffer>): AudioBuffer {
  const buffer = new AudioBuffer({
    length: voice.length,
    numberOfChannels: 1,
    sampleRate: SAMPLE_RATE,
  });
  buffer.copyToChannel(voice, 0);
  return buffer;
}

/** The voices plus one backing track, exactly as long as the clip. */
export async function renderMix(input: MixInput): Promise<AudioBuffer> {
  const length = Math.round((input.durationMs / 1000) * SAMPLE_RATE);
  const context = new OfflineAudioContext(2, length, SAMPLE_RATE);
  for (const [buffer, level] of [
    [voiceToBuffer(input.voice), input.voiceLevel],
    [input.backing, input.backingLevel],
    [input.partner, input.partnerLevel ?? 1],
  ] as const) {
    if (!buffer) continue;
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    gain.gain.value = level;
    source.connect(gain).connect(context.destination);
    source.start(0);
  }
  const mix = await context.startRendering();
  // Turn the whole mix down rather than let it clip.
  let peak = 0;
  for (let ch = 0; ch < mix.numberOfChannels; ch++)
    for (const v of mix.getChannelData(ch)) peak = Math.max(peak, Math.abs(v));
  if (peak > 0.98) {
    const scale = 0.98 / peak;
    for (let ch = 0; ch < mix.numberOfChannels; ch++) {
      const data = mix.getChannelData(ch);
      for (let i = 0; i < data.length; i++) data[i] *= scale;
    }
  }
  return mix;
}

/** 16-bit PCM WAV. The fallback download when a video can't be made. */
export function encodeWav(channels: Float32Array[], sampleRate: number): Blob {
  const count = channels.length;
  const frames = channels[0].length;
  const bytes = frames * count * 2;
  const view = new DataView(new ArrayBuffer(44 + bytes));
  const text = (at: number, s: string) =>
    [...s].forEach((ch, i) => view.setUint8(at + i, ch.charCodeAt(0)));
  text(0, 'RIFF');
  view.setUint32(4, 36 + bytes, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, count, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * count * 2, true);
  view.setUint16(32, count * 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, bytes, true);
  let at = 44;
  for (let i = 0; i < frames; i++)
    for (const channel of channels) {
      const v = Math.max(-1, Math.min(1, channel[i]));
      view.setInt16(at, Math.round(v * 32767), true);
      at += 2;
    }
  return new Blob([view.buffer as ArrayBuffer], { type: 'audio/wav' });
}

export const mixToWav = (mix: AudioBuffer) =>
  encodeWav(
    Array.from({ length: mix.numberOfChannels }, (_, ch) =>
      mix.getChannelData(ch)
    ),
    mix.sampleRate
  );
