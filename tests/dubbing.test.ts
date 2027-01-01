import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { clipAsset, CLIPS, nextClip } from '../src/features/dubbing/clips';
import { encodeWav } from '../src/features/dubbing/mixer';
import { rewrite } from '../src/features/dubbing/rewrites';
import {
  alignTake,
  clampSync,
  clipProblems,
  cueAt,
  loudestRms,
  QUIET_RMS,
} from '../src/features/dubbing/timeline';

const RATE = 48000;
/** A silent recording with a single spike at `ms`. */
function spikeAt(ms: number, lengthMs: number) {
  const samples = new Float32Array((lengthMs / 1000) * RATE);
  samples[Math.round((ms / 1000) * RATE)] = 1;
  return samples;
}
const spikeMs = (samples: Float32Array) =>
  Math.round((samples.findIndex((v) => v !== 0) / RATE) * 1000);

test('every clip is valid and all of its media is in place', () => {
  assert.equal(new Set(CLIPS.map((c) => c.id)).size, CLIPS.length);
  for (const clip of CLIPS) {
    assert.deepEqual(clipProblems(clip), [], clip.id);
    assert.ok(clip.durationMs >= 10000 && clip.durationMs <= 20000, clip.id);
    for (const file of [clip.video, clip.backing, clip.poster, clip.sample]) {
      const path = fileURLToPath(
        new URL(`../public${clipAsset(clip, file)}`, import.meta.url)
      );
      assert.ok(existsSync(path) && statSync(path).size > 1000, path);
    }
  }
});

test('broken manifests are reported', () => {
  const clip = structuredClone(CLIPS[0]);
  clip.cues[1].inMs = clip.cues[0].outMs - 100;
  clip.cues[3].outMs = clip.durationMs + 1;
  assert.equal(clipProblems(clip).length, 2);
  clip.cues = clip.cues.filter((cue) => cue.role === 'A');
  assert.ok(clipProblems(clip).includes('role B never speaks'));
});

test('cueAt gives the line being spoken, the next one and progress', () => {
  const { cues } = CLIPS[0]; // 1000-3500, 4200-6600, 7500-9800, 10800-14000
  assert.deepEqual(cueAt(cues, 0), {
    current: null,
    next: cues[0],
    progress: 0,
  });
  assert.deepEqual(cueAt(cues, 2250), {
    current: cues[0],
    next: cues[1],
    progress: 0.5,
  });
  assert.equal(cueAt(cues, 3500).current, null, 'a line ends at outMs');
  assert.equal(cueAt(cues, 14500).next, null);
});

test('a take is trimmed by its lead-in and always fits the clip exactly', () => {
  const take = spikeAt(2200, 16000);
  const out = alignTake(take, RATE, {
    leadMs: 200,
    syncMs: 0,
    durationMs: 15000,
  });
  assert.equal(out.length, 15 * RATE);
  assert.equal(spikeMs(out), 2000);
});

test('positive sync delays the voice and negative sync pulls it forward', () => {
  const take = spikeAt(2200, 16000);
  const at = (syncMs: number) =>
    spikeMs(alignTake(take, RATE, { leadMs: 200, syncMs, durationMs: 15000 }));
  assert.equal(at(500), 2500);
  assert.equal(at(-500), 1500);
});

test('a recording shorter than the clip is padded with silence', () => {
  const take = new Float32Array(RATE).fill(0.5);
  const out = alignTake(take, RATE, {
    leadMs: 0,
    syncMs: 300,
    durationMs: 3000,
  });
  assert.equal(out.length, 3 * RATE);
  assert.equal(out[0.1 * RATE], 0);
  assert.equal(out[0.6 * RATE], 0.5);
  assert.equal(out[2 * RATE], 0);
  assert.equal(
    alignTake(new Float32Array(0), RATE, {
      leadMs: 900,
      syncMs: 0,
      durationMs: 1000,
    }).length,
    RATE
  );
});

test('sync moves in 50 ms steps and stops at half a second', () => {
  assert.equal(clampSync(70), 50);
  assert.equal(clampSync(900), 500);
  assert.equal(clampSync(-900), -500);
  assert.ok(Object.is(clampSync(-10), 0));
});

test('one short spoken line is enough to not count as silence', () => {
  const quiet = new Float32Array(15 * RATE).fill(0.001);
  assert.ok(loudestRms(quiet, RATE) < QUIET_RMS);
  quiet.fill(0.1, 5 * RATE, 5.5 * RATE);
  assert.ok(loudestRms(quiet, RATE) > QUIET_RMS);
});

test('WAV files have a correct header and clamp loud samples', async () => {
  const wav = encodeWav([Float32Array.of(0, 2), Float32Array.of(-2, 0)], RATE);
  const view = new DataView(await wav.arrayBuffer());
  assert.equal(view.byteLength, 44 + 8);
  assert.equal(view.getUint16(22, true), 2);
  assert.equal(view.getUint32(24, true), RATE);
  assert.deepEqual(
    [44, 46, 48, 50].map((at) => view.getInt16(at, true)),
    [0, -32767, 32767, 0]
  );
});

test('"Play Another" cycles through the library', () => {
  let clip = CLIPS[0];
  for (let i = 0; i < CLIPS.length; i++) clip = nextClip(clip.id);
  assert.equal(clip, CLIPS[0]);
});

test('a rewritten line keeps its role and timing, and the clip is untouched', () => {
  const [clip] = CLIPS;
  const script = rewrite(clip, ['', '  They were extra large. ', '   ']);
  assert.deepEqual(script.cues[0], clip.cues[0]);
  assert.deepEqual(script.cues[1], {
    ...clip.cues[1],
    text: 'They were extra large.',
    rewritten: true,
  });
  assert.equal(script.cues[2].text, clip.cues[2].text);
  assert.equal(clip.cues[1].rewritten, undefined);
});
