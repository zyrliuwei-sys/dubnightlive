import type { Clip, Cue } from './clips';
import { decodeAudio, SAMPLE_RATE, type ClipMedia } from './media';

/* The player's own video. It is read in this tab and never uploaded. */

export const OWN_MIN_MS = 2000;
export const OWN_MAX_MS = 120_000;
export const OWN_MAX_BYTES = 500 * 1024 * 1024;
export const OWN_MAX_CUES = 40;
export const OWN_LINE_LENGTH = 120;

export type OwnVideoProblem =
  'too-big' | 'too-long' | 'too-short' | 'unreadable' | 'unplayable';

export class OwnVideoError extends Error {
  constructor(public problem: OwnVideoProblem) {
    super(`Video ${problem}`);
  }
}

/** The browser has to be able to show it, not just to read the file. */
function canShow(file: Blob): Promise<boolean> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    const url = URL.createObjectURL(file);
    const finish = (ok: boolean) => {
      clearTimeout(timer);
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), 15_000);
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.onloadeddata = () => {
      video.onerror = null;
      finish(video.videoWidth > 0);
    };
    video.onerror = () => finish(false);
    video.src = url;
    video.load();
  });
}

/** Checks a chosen file and describes it as a clip with an empty script. */
export async function openOwnVideo(
  file: File,
  roles: Clip['roles']
): Promise<Clip> {
  if (file.size > OWN_MAX_BYTES) throw new OwnVideoError('too-big');
  const mb = await import('mediabunny');
  const input = new mb.Input({
    formats: mb.ALL_FORMATS,
    source: new mb.BlobSource(file),
  });
  let durationMs: number;
  try {
    const track = await input.getPrimaryVideoTrack();
    const codec = await track?.getCodec();
    // The picture is copied as it is, so MP4 has to be able to hold it.
    if (
      !track ||
      !codec ||
      !new mb.Mp4OutputFormat().getSupportedVideoCodecs().includes(codec)
    )
      throw new OwnVideoError('unreadable');
    durationMs = Math.floor((await track.computeDuration()) * 1000);
  } catch (error) {
    throw error instanceof OwnVideoError
      ? error
      : new OwnVideoError('unreadable');
  } finally {
    input.dispose();
  }
  if (durationMs < OWN_MIN_MS) throw new OwnVideoError('too-short');
  if (durationMs > OWN_MAX_MS) throw new OwnVideoError('too-long');
  if (!(await canShow(file))) throw new OwnVideoError('unplayable');
  return {
    id: 'my-video',
    version: 1,
    title: file.name.replace(/\.[^.]+$/, '').slice(0, 60) || 'Video',
    tagline: '',
    themes: [],
    durationMs,
    language: 'en',
    assetStatus: 'cleared',
    video: '',
    backing: '',
    poster: '',
    sample: '',
    roles,
    cues: [],
  };
}

/** The original sound, or silence when there is none we can decode. */
async function originalSound(file: File): Promise<AudioBuffer> {
  const mb = await import('mediabunny');
  const input = new mb.Input({
    formats: mb.ALL_FORMATS,
    source: new mb.BlobSource(file),
  });
  try {
    const track = await input.getPrimaryAudioTrack();
    if (track && (await track.canDecode())) {
      const parts: { buffer: AudioBuffer; timestamp: number }[] = [];
      for await (const part of new mb.AudioBufferSink(track).buffers())
        parts.push(part);
      const last = parts.at(-1);
      if (last) {
        const rate = last.buffer.sampleRate;
        const out = new AudioBuffer({
          length: Math.max(
            1,
            Math.ceil((last.timestamp + last.buffer.duration) * rate)
          ),
          numberOfChannels: Math.min(2, last.buffer.numberOfChannels),
          sampleRate: rate,
        });
        for (const { buffer, timestamp } of parts) {
          const at = Math.round(timestamp * rate);
          for (let ch = 0; ch < out.numberOfChannels; ch++) {
            const data = buffer.getChannelData(ch);
            // A few codecs start just before zero.
            const from = Math.max(0, -at);
            if (from < data.length && at + from < out.length)
              out.copyToChannel(data.subarray(from), ch, at + from);
          }
        }
        return out;
      }
    } else if (track) return await decodeAudio(await file.arrayBuffer());
  } catch (error) {
    console.warn('Original sound could not be read', error);
  } finally {
    input.dispose();
  }
  return new AudioBuffer({ length: 1, sampleRate: SAMPLE_RATE });
}

export async function loadOwnMedia(
  file: File,
  signal: AbortSignal
): Promise<ClipMedia> {
  const backing = await originalSound(file);
  signal.throwIfAborted();
  return { video: file, videoUrl: URL.createObjectURL(file), backing };
}

/* ------------------------------------------------------------------ script */
const MIN_CUE_MS = 300;
const NEW_CUE_MS = 2500;
const tidy = (ms: number) => Math.round(ms / 100) * 100;

/** Where a new line would go at `ms`, or null when there is no room left. */
export function roomFor(cues: Cue[], ms: number, durationMs: number) {
  if (cues.length >= OWN_MAX_CUES) return null;
  let inMs = tidy(ms);
  for (const cue of cues)
    if (inMs >= cue.inMs && inMs < cue.outMs) inMs = cue.outMs;
  const next = cues.find((cue) => cue.inMs >= inMs)?.inMs ?? durationMs;
  const outMs = Math.min(inMs + NEW_CUE_MS, next);
  return outMs - inMs >= MIN_CUE_MS ? { inMs, outMs } : null;
}

/** A line at `ms`, for whoever did not speak just before. */
export function addCue(cues: Cue[], ms: number, durationMs: number): Cue[] {
  const room = roomFor(cues, ms, durationMs);
  if (!room) return cues;
  const before = cues.filter((cue) => cue.inMs < room.inMs).at(-1);
  const role = before?.role === 'A' ? 'B' : 'A';
  return [...cues, { role, text: '', ...room } satisfies Cue].sort(
    (a, b) => a.inMs - b.inMs
  );
}

/** Times stay between the neighbours, so lines can never overlap. */
export function retimeCue(
  cues: Cue[],
  index: number,
  edge: 'inMs' | 'outMs',
  ms: number,
  durationMs: number
): Cue[] {
  const cue = cues[index];
  const low =
    edge === 'inMs' ? (cues[index - 1]?.outMs ?? 0) : cue.inMs + MIN_CUE_MS;
  const high =
    edge === 'inMs'
      ? cue.outMs - MIN_CUE_MS
      : (cues[index + 1]?.inMs ?? durationMs);
  const value = Math.max(low, Math.min(high, tidy(ms)));
  return cues.map((c, i) => (i === index ? { ...c, [edge]: value } : c));
}
