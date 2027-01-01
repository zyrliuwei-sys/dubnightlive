/**
 * Remote duets: one person records a role, a friend opens the link and records
 * the other. Anonymous by design, so the random id is the only way in, and
 * everything is removed once the link has expired.
 */
import { and, count, eq, gt, inArray, isNull, lt } from 'drizzle-orm';

import { db } from '@/core/db';
import { runtimeBucket } from '@/core/storage/bucket';
import { duet, type Duet } from '@/config/db/schema';

export const DUET_DAYS = 7;
/** 16 seconds of AAC is about 200 KB. */
export const MAX_VOICE_BYTES = 600 * 1024;
/** Keeps an upload flood from growing storage without bound. */
const MAX_LIVE_DUETS = 10_000;
const CLEANUP_BATCH = 10;
const ID = /^[a-f0-9]{32}$/;

/** A problem worth telling the visitor about. `status` is the HTTP status. */
export class DuetError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message);
  }
}

const randomHex = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('');

async function sha256(text: string) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(text)
  );
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('');
}

function bucket() {
  const found = runtimeBucket();
  if (!found) throw new DuetError('Invites are not available right now.', 503);
  return found;
}

/** Only MP4 audio, judged by its bytes and never by the declared type. */
function checkVoice(voice: Uint8Array) {
  if (voice.length > MAX_VOICE_BYTES)
    throw new DuetError('That recording is too large.', 413);
  if (
    voice.length < 100 ||
    String.fromCharCode(...voice.subarray(4, 8)) !== 'ftyp'
  )
    throw new DuetError('That recording could not be read.', 400);
}

async function storeVoice(voice: Uint8Array) {
  checkVoice(voice);
  // The bucket has a public domain: this key is never sent to anyone.
  const key = `duets/${randomHex()}${randomHex()}.m4a`;
  await bucket().put(key, voice, {
    httpMetadata: { contentType: 'audio/mp4' },
  });
  return key;
}

async function remove(rows: Duet[]) {
  if (!rows.length) return;
  await bucket().delete(
    rows.flatMap((row) => [row.voiceKey, row.replyKey ?? []].flat())
  );
  await db()
    .delete(duet)
    .where(
      inArray(
        duet.id,
        rows.map((row) => row.id)
      )
    );
}

/** A few at a time, on requests that touch duets anyway. Never throws. */
export async function removeExpiredDuets(now = new Date()) {
  try {
    await remove(
      await db()
        .select()
        .from(duet)
        .where(lt(duet.expiresAt, now))
        .limit(CLEANUP_BATCH)
    );
  } catch (error) {
    console.error('Duet cleanup failed', error);
  }
}

export async function createDuet(input: {
  clipId: string;
  clipVersion: number;
  role: 'A' | 'B';
  lines: string[];
  voice: Uint8Array;
}) {
  const now = new Date();
  const [live] = await db()
    .select({ total: count() })
    .from(duet)
    .where(gt(duet.expiresAt, now));
  if (live.total >= MAX_LIVE_DUETS)
    throw new DuetError('Too many invites are open. Try again later.', 503);

  const voiceKey = await storeVoice(input.voice);
  const id = randomHex();
  const ownerToken = randomHex();
  const expiresAt = new Date(now.getTime() + DUET_DAYS * 86_400_000);
  try {
    await db()
      .insert(duet)
      .values({
        id,
        clipId: input.clipId,
        clipVersion: input.clipVersion,
        role: input.role,
        lines: JSON.stringify(input.lines),
        ownerHash: await sha256(ownerToken),
        voiceKey,
        createdAt: now,
        expiresAt,
      });
  } catch (error) {
    await bucket().delete(voiceKey);
    throw error;
  }
  return { id, ownerToken, expiresAt };
}

async function find(id: string): Promise<Duet> {
  const [row] = ID.test(id)
    ? await db()
        .select()
        .from(duet)
        .where(and(eq(duet.id, id), gt(duet.expiresAt, new Date())))
        .limit(1)
    : [];
  if (!row) throw new DuetError('This invite has expired.', 404);
  return row;
}

/** What anyone holding the link may know. */
export async function getDuet(id: string) {
  const row = await find(id);
  return {
    id: row.id,
    clipId: row.clipId,
    clipVersion: row.clipVersion,
    role: row.role as 'A' | 'B',
    lines: JSON.parse(row.lines) as string[],
    done: !!row.replyKey,
    expiresAt: row.expiresAt,
  };
}

export async function getDuetVoice(id: string, part: 'first' | 'reply') {
  const row = await find(id);
  const key = part === 'first' ? row.voiceKey : row.replyKey;
  const object = key ? await bucket().get(key) : null;
  if (!object) throw new DuetError('This recording is not here.', 404);
  return object.arrayBuffer();
}

/** The first answer wins; a second one is refused and leaves nothing behind. */
export async function answerDuet(id: string, voice: Uint8Array) {
  const taken = () =>
    new DuetError('Somebody has already recorded this part.', 409);
  if ((await find(id)).replyKey) throw taken();
  const replyKey = await storeVoice(voice);
  await db()
    .update(duet)
    .set({ replyKey })
    .where(and(eq(duet.id, id), isNull(duet.replyKey)));
  const [row] = await db()
    .select({ replyKey: duet.replyKey })
    .from(duet)
    .where(eq(duet.id, id));
  if (row?.replyKey === replyKey) return;
  await bucket().delete(replyKey);
  throw row ? taken() : new DuetError('This invite has expired.', 404);
}

/** Only the browser that made the invite holds the token. */
export async function deleteDuet(id: string, ownerToken: string) {
  const row = await find(id);
  if (row.ownerHash !== (await sha256(ownerToken)))
    throw new DuetError('Only the person who made this can delete it.', 403);
  await remove([row]);
}
