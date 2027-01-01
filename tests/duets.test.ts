import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, beforeEach, test } from 'node:test';
import { eq } from 'drizzle-orm';

const directory = await mkdtemp(join(tmpdir(), 'duets-test-'));
Object.assign(process.env, {
  DATABASE_PROVIDER: 'sqlite',
  DATABASE_URL: `file:${directory}/test.db`,
  AUTH_SECRET: 'isolated-duets-test-not-a-real-secret',
  NODE_ENV: 'test',
  VITE_APP_URL: 'http://localhost:3000',
});
execFileSync(
  process.execPath,
  [
    'node_modules/drizzle-kit/bin.cjs',
    'push',
    '--dialect=sqlite',
    '--schema=./src/config/db/schema.sqlite.ts',
    `--url=${process.env.DATABASE_URL}`,
    '--force',
  ],
  { stdio: 'pipe', env: process.env }
);
const { db } = await import('../src/core/db');
const { duet } = await import('../src/config/db/schema');
const duets = await import('../src/modules/duets/service');
const { Route: createRoute } = await import('../src/routes/api/duets');

const files = new Map<string, Uint8Array>();
const runtime = globalThis as { __CF_ENV__?: unknown };
const env = {
  BUCKET: {
    get: async (key: string) => {
      const body = files.get(key);
      return body
        ? { arrayBuffer: async () => body.slice().buffer as ArrayBuffer }
        : null;
    },
    put: async (key: string, body: Uint8Array) => void files.set(key, body),
    delete: async (keys: string | string[]) => {
      for (const key of [keys].flat()) files.delete(key);
    },
  },
};
beforeEach(async () => {
  runtime.__CF_ENV__ = env;
  files.clear();
  await db().delete(duet);
});
after(() => rm(directory, { recursive: true, force: true }));

/** Just enough of an MP4 to pass the check, told apart by its last byte. */
function voice(mark = 1, size = 200) {
  const bytes = new Uint8Array(size);
  bytes.set(new TextEncoder().encode('ftyp'), 4);
  bytes[size - 1] = mark;
  return bytes;
}
const make = (mark = 1) =>
  duets.createDuet({
    clipId: 'missing-pizza',
    clipVersion: 1,
    role: 'A',
    lines: ['', 'hi'],
    voice: voice(mark),
  });
const status = (code: number) => (error: unknown) =>
  error instanceof duets.DuetError && error.status === code;

test('a friend hears the first voice, answers, and both parts can be played', async () => {
  const { id } = await make(7);
  const before = await duets.getDuet(id);
  assert.equal(before.done, false);
  assert.deepEqual(before.lines, ['', 'hi']);
  assert.ok(!/key|hash|token/i.test(Object.keys(before).join()));
  assert.equal(new Uint8Array(await duets.getDuetVoice(id, 'first')).at(-1), 7);
  await assert.rejects(duets.getDuetVoice(id, 'reply'), status(404));
  await duets.answerDuet(id, voice(9));
  assert.equal((await duets.getDuet(id)).done, true);
  assert.equal(new Uint8Array(await duets.getDuetVoice(id, 'reply')).at(-1), 9);
});

test('when several people answer at once, exactly one wins and leaves one file', async () => {
  const { id } = await make();
  const results = await Promise.allSettled(
    [2, 3, 4, 5].map((mark) => duets.answerDuet(id, voice(mark)))
  );
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
  for (const r of results)
    if (r.status === 'rejected') assert.ok(status(409)(r.reason));
  assert.equal(files.size, 2);
  const winner = results.findIndex((r) => r.status === 'fulfilled') + 2;
  assert.equal(
    new Uint8Array(await duets.getDuetVoice(id, 'reply')).at(-1),
    winner
  );
});

test('only the owner can delete, and deleting removes both voices', async () => {
  const { id, ownerToken } = await make();
  await duets.answerDuet(id, voice(2));
  await assert.rejects(duets.deleteDuet(id, 'wrong'), status(403));
  assert.equal(files.size, 2);
  await duets.deleteDuet(id, ownerToken);
  assert.equal(files.size, 0);
  await assert.rejects(duets.getDuet(id), status(404));
});

test('an expired invite is closed at once and cleaned up later', async () => {
  const { id, ownerToken } = await make();
  const kept = await make();
  await db()
    .update(duet)
    .set({ expiresAt: new Date(Date.now() - 1000) })
    .where(eq(duet.id, id));
  await assert.rejects(duets.getDuet(id), status(404));
  await assert.rejects(duets.getDuetVoice(id, 'first'), status(404));
  await assert.rejects(duets.answerDuet(id, voice()), status(404));
  await assert.rejects(duets.deleteDuet(id, ownerToken), status(404));
  await duets.removeExpiredDuets();
  assert.equal(files.size, 1);
  assert.equal((await duets.getDuet(kept.id)).id, kept.id);
});

test('files that are not small MP4 audio are refused and nothing is stored', async () => {
  const save = (bytes: Uint8Array) =>
    duets.createDuet({
      clipId: 'missing-pizza',
      clipVersion: 1,
      role: 'A',
      lines: [],
      voice: bytes,
    });
  await assert.rejects(save(new Uint8Array(500)), status(400));
  await assert.rejects(save(voice(1, duets.MAX_VOICE_BYTES + 1)), status(413));
  assert.equal(files.size, 0);
  assert.equal((await db().select().from(duet)).length, 0);
});

test('without storage the visitor gets a clear answer, not a crash', async () => {
  runtime.__CF_ENV__ = undefined;
  await assert.rejects(make(), status(503));
});

test('malformed ids never reach the database or storage', async () => {
  for (const id of ['', '../x', 'A'.repeat(32), `${'a'.repeat(31)}'`])
    await assert.rejects(duets.getDuet(id), status(404));
});

let caller = 0;
async function post(fields: Record<string, string>, bytes = voice()) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  form.set('voice', new Blob([bytes as Uint8Array<ArrayBuffer>]), 'voice.m4a');
  const packed = new Response(form);
  const body = await packed.arrayBuffer();
  const handlers = (
    createRoute.options.server as unknown as {
      handlers: { POST: (c: { request: Request }) => Promise<Response> };
    }
  ).handlers;
  return handlers.POST({
    request: new Request('http://localhost/api/duets', {
      method: 'POST',
      body,
      headers: {
        'content-type': packed.headers.get('content-type')!,
        'content-length': String(body.byteLength),
        'cf-connecting-ip': `10.0.0.${++caller}`,
        'x-forwarded-for': `10.0.0.${caller}`,
      },
    }),
  });
}

test('the API checks scene and role, and trims lines to the script', async () => {
  const good = { clipId: 'missing-pizza', role: 'B', lines: '[]' };
  assert.equal((await post({ ...good, clipId: 'nope' })).status, 400);
  assert.equal((await post({ ...good, role: 'C' })).status, 400);
  assert.equal((await post({ ...good, lines: '{' })).status, 400);
  assert.equal(
    (await post(good, voice(1, duets.MAX_VOICE_BYTES + 20_000))).status,
    413
  );
  assert.equal(files.size, 0);
  const made = await post({
    ...good,
    lines: JSON.stringify(['x'.repeat(5000), 5, null, 'ok', 'extra', 'extra']),
  });
  const json = await made.json();
  assert.equal(json.code, 0);
  const { lines } = await duets.getDuet(json.data.id);
  assert.equal(lines.length, 4);
  assert.ok(lines[0].length < 200);
  assert.deepEqual(lines.slice(1), ['', '', 'ok']);
});
