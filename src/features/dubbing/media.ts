import { clipAsset, type Clip } from './clips';

export const SAMPLE_RATE = 48000;

export interface ClipMedia {
  videoBytes: ArrayBuffer;
  /** Object URL for videoBytes. Revoke with releaseClipMedia. */
  videoUrl: string;
  backing: AudioBuffer;
}

/** Without these the browser can show the example but not record. */
export function canRecord(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof MediaRecorder !== 'undefined' &&
    typeof AudioContext !== 'undefined' &&
    typeof OfflineAudioContext !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia
  );
}

/** Decode at a fixed rate without needing a live (user-started) context. */
export function decodeAudio(bytes: ArrayBuffer): Promise<AudioBuffer> {
  return new OfflineAudioContext(1, 1, SAMPLE_RATE).decodeAudioData(bytes);
}

async function fetchBytes(url: string, signal: AbortSignal) {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Could not load ${url} (${res.status})`);
  return res.arrayBuffer();
}

/** Only this clip's picture and backing track. Nothing else is fetched. */
export async function loadClipMedia(
  clip: Clip,
  signal: AbortSignal
): Promise<ClipMedia> {
  const [videoBytes, backingBytes] = await Promise.all([
    fetchBytes(clipAsset(clip, clip.video), signal),
    fetchBytes(clipAsset(clip, clip.backing), signal),
  ]);
  const backing = await decodeAudio(backingBytes);
  signal.throwIfAborted();
  return {
    videoBytes,
    videoUrl: URL.createObjectURL(
      new Blob([videoBytes], { type: 'video/mp4' })
    ),
    backing,
  };
}

export function releaseClipMedia(media: ClipMedia) {
  URL.revokeObjectURL(media.videoUrl);
}
