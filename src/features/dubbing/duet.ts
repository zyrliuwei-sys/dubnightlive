import { apiGetBytes, apiPost, apiPostForm } from '@/lib/api-client';

import type { Clip, RoleId } from './clips';
import { decodeAudio, SAMPLE_RATE } from './media';
import type { Rewrites } from './rewrites';

/* A scene voiced by two people in different places, one after the other. */

export interface DuetInfo {
  id: string;
  clipId: string;
  clipVersion: number;
  /** The role the inviter recorded. */
  role: RoleId;
  lines: Rewrites;
  done: boolean;
  expiresAt: string;
}

const form = (voice: Blob) => {
  const data = new FormData();
  data.set('voice', voice, 'voice.m4a');
  return data;
};

export async function createDuet(input: {
  clip: Clip;
  role: RoleId;
  lines: Rewrites;
  voice: Blob;
}): Promise<string> {
  const data = form(input.voice);
  data.set('clipId', input.clip.id);
  data.set('role', input.role);
  data.set('lines', JSON.stringify(input.lines));
  const made = await apiPostForm<{ id: string; ownerToken: string }>(
    '/api/duets',
    data
  );
  rememberOwner(made.id, made.ownerToken);
  return made.id;
}

export const answerDuet = (id: string, voice: Blob) =>
  apiPostForm(`/api/duets/${id}/reply`, form(voice));

export const deleteDuet = (id: string, ownerToken: string) =>
  apiPost(`/api/duets/${id}/delete`, { ownerToken });

/** One half, as long as the scene no matter how the codec padded it. */
export async function loadDuetVoice(
  id: string,
  part: 'first' | 'reply',
  durationMs: number
): Promise<AudioBuffer> {
  const decoded = await decodeAudio(
    await apiGetBytes(`/api/duets/${id}/voice?part=${part}`)
  );
  const out = new AudioBuffer({
    length: Math.round((durationMs / 1000) * SAMPLE_RATE),
    numberOfChannels: 1,
    sampleRate: SAMPLE_RATE,
  });
  out.copyToChannel(decoded.getChannelData(0).subarray(0, out.length), 0);
  return out;
}

/* This browser made the invite, so it may delete it. */
const ownerKey = (id: string) => `duet-owner-${id}`;
function rememberOwner(id: string, token: string) {
  try {
    localStorage.setItem(ownerKey(id), token);
  } catch {
    // storage blocked: the invite still works and still expires
  }
}
export function ownerToken(id: string): string | null {
  try {
    return localStorage.getItem(ownerKey(id));
  } catch {
    return null;
  }
}
export function forgetOwner(id: string) {
  try {
    localStorage.removeItem(ownerKey(id));
  } catch {
    // nothing was stored
  }
}
