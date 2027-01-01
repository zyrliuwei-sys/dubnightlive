import { decodeAudio } from './media';

export type MicErrorKind = 'denied' | 'missing' | 'busy' | 'failed';

export class MicError extends Error {
  constructor(public kind: MicErrorKind) {
    super(`Microphone ${kind}`);
  }
}

function micErrorKind(error: unknown): MicErrorKind {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied';
  if (name === 'NotFoundError' || name === 'OverconstrainedError')
    return 'missing';
  if (name === 'NotReadableError' || name === 'AbortError') return 'busy';
  return 'failed';
}

/* Containers vary by browser; ask instead of assuming, then decode for real. */
const MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/mp4;codecs=mp4a.40.2',
  'audio/mp4',
  'audio/ogg;codecs=opus',
];

export interface RawTake {
  samples: Float32Array;
  sampleRate: number;
}

/**
 * One open microphone. Audio never leaves this object except as the decoded
 * samples returned by stop(). Always close() it: that turns the mic light off.
 */
export class Microphone {
  /** Called once if the mic is unplugged or taken by a call. */
  onLost: (() => void) | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private readonly analyser: AnalyserNode;
  private readonly source: MediaStreamAudioSourceNode;
  private readonly buffer: Float32Array<ArrayBuffer>;
  private closed = false;

  private constructor(
    private readonly stream: MediaStream,
    context: AudioContext
  ) {
    this.source = context.createMediaStreamSource(stream);
    this.analyser = context.createAnalyser();
    this.analyser.fftSize = 1024;
    this.buffer = new Float32Array(this.analyser.fftSize);
    // Not connected to the speakers: you never hear yourself live.
    this.source.connect(this.analyser);
    const track = stream.getAudioTracks()[0];
    const lost = () => {
      if (!this.closed) this.onLost?.();
    };
    track.addEventListener('ended', lost);
    track.addEventListener('mute', () => {
      if (this.recorder) lost();
    });
  }

  static async open(context: AudioContext): Promise<Microphone> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      return new Microphone(stream, context);
    } catch (error) {
      throw new MicError(micErrorKind(error));
    }
  }

  /** Current input level, 0 to 1. */
  level(): number {
    this.analyser.getFloatTimeDomainData(this.buffer);
    let sum = 0;
    for (const v of this.buffer) sum += v * v;
    return Math.min(1, Math.sqrt(sum / this.buffer.length) * 5);
  }

  /** Resolves with performance.now() at the moment capture really began. */
  start(): Promise<number> {
    const mimeType = MIME_TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    const recorder = new MediaRecorder(
      this.stream,
      mimeType ? { mimeType, audioBitsPerSecond: 128000 } : undefined
    );
    this.recorder = recorder;
    this.chunks = [];
    recorder.ondataavailable = (e) => {
      if (this.recorder === recorder && e.data.size) this.chunks.push(e.data);
    };
    return new Promise((resolve, reject) => {
      recorder.onstart = () => resolve(performance.now());
      recorder.onerror = () => reject(new MicError('failed'));
      recorder.start();
    });
  }

  async stop(): Promise<RawTake> {
    const recorder = this.recorder;
    if (!recorder) throw new MicError('failed');
    await new Promise<void>((resolve) => {
      if (recorder.state === 'inactive') return resolve();
      recorder.onstop = () => resolve();
      recorder.stop();
    });
    const blob = new Blob(this.chunks, { type: recorder.mimeType });
    this.recorder = null;
    this.chunks = [];
    const decoded = await decodeAudio(await blob.arrayBuffer());
    return {
      samples: decoded.getChannelData(0),
      sampleRate: decoded.sampleRate,
    };
  }

  /** Drop an unfinished recording. */
  cancel() {
    const recorder = this.recorder;
    this.recorder = null;
    this.chunks = [];
    if (recorder && recorder.state !== 'inactive') recorder.stop();
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.cancel();
    this.source.disconnect();
    this.stream.getTracks().forEach((track) => track.stop());
  }
}
