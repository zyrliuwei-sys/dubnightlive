import type { Clip, Cue } from './clips';

/* Pure timeline maths. Zero is always the first frame of the video. */

export const SYNC_STEP_MS = 50;
export const SYNC_LIMIT_MS = 500;

/** Problems that would make a clip unplayable; empty when it is fine. */
export function clipProblems(clip: Clip): string[] {
  const problems: string[] = [];
  const cues = clip.cues;
  for (const role of ['A', 'B'] as const) {
    if (!clip.roles[role]) problems.push(`role ${role} has no name`);
    if (!cues.some((cue) => cue.role === role))
      problems.push(`role ${role} never speaks`);
  }
  if (!cues.length || cues[0].inMs < 1000)
    problems.push('first line needs one second of lead-in');
  cues.forEach((cue, i) => {
    if (cue.outMs <= cue.inMs) problems.push(`cue ${i} ends before it starts`);
    if (cue.outMs > clip.durationMs)
      problems.push(`cue ${i} overruns the clip`);
    if (i && cue.inMs < cues[i - 1].outMs)
      problems.push(`cue ${i} overlaps the previous line`);
  });
  return problems;
}

export interface CuePosition {
  /** Line being spoken now, or null between lines. */
  current: Cue | null;
  /** Next line to come, or null after the last one starts. */
  next: Cue | null;
  /** 0 to 1 through the current line. */
  progress: number;
}

export function cueAt(cues: Cue[], ms: number): CuePosition {
  const current = cues.find((cue) => ms >= cue.inMs && ms < cue.outMs) ?? null;
  return {
    current,
    next: cues.find((cue) => cue.inMs > ms) ?? null,
    progress: current
      ? (ms - current.inMs) / (current.outMs - current.inMs)
      : 0,
  };
}

export function clampSync(ms: number): number {
  const stepped = Math.round(ms / SYNC_STEP_MS) * SYNC_STEP_MS;
  return Math.max(-SYNC_LIMIT_MS, Math.min(SYNC_LIMIT_MS, stepped)) || 0;
}

/**
 * Lay a raw recording onto the clip: exactly `durationMs` long, video zero at
 * index zero. `leadMs` is how long the recorder ran before the video started.
 * Positive `syncMs` moves the voice later. Preview and export both use the
 * result, so they can never disagree.
 */
export function alignTake(
  samples: Float32Array,
  sampleRate: number,
  opts: { leadMs: number; syncMs: number; durationMs: number }
): Float32Array<ArrayBuffer> {
  const toSamples = (ms: number) => Math.round((ms / 1000) * sampleRate);
  const out = new Float32Array(toSamples(opts.durationMs));
  const shift = toSamples(opts.leadMs - opts.syncMs);
  const from = Math.max(0, shift);
  const to = Math.min(samples.length, shift + out.length);
  if (to > from) out.set(samples.subarray(from, to), from - shift);
  // Short fades, so a cut at either end never clicks.
  const fade = Math.min(toSamples(8), out.length >> 1);
  for (let i = 0; i < fade; i++) {
    out[i] *= i / fade;
    out[out.length - 1 - i] *= i / fade;
  }
  return out;
}

/**
 * Loudest 50 ms of the take, as RMS. Used only to warn about a quiet mic,
 * never to throw a take away.
 */
export function loudestRms(samples: Float32Array, sampleRate: number): number {
  const size = Math.max(1, Math.round(sampleRate * 0.05));
  let best = 0;
  for (let start = 0; start < samples.length; start += size) {
    const end = Math.min(samples.length, start + size);
    let sum = 0;
    for (let i = start; i < end; i++) sum += samples[i] * samples[i];
    best = Math.max(best, Math.sqrt(sum / (end - start)));
  }
  return best;
}
export const QUIET_RMS = 0.012;

export function formatClock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
