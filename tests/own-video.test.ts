import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Cue } from '../src/features/dubbing/clips';
import {
  addCue,
  OWN_MAX_CUES,
  retimeCue,
  roomFor,
} from '../src/features/dubbing/own-video';

const TOTAL = 10_000;
const line = (role: 'A' | 'B', inMs: number, outMs: number): Cue => ({
  role,
  inMs,
  outMs,
  text: '',
});
function assertTidy(cues: Cue[]) {
  cues.forEach((cue, i) => {
    assert.ok(cue.outMs - cue.inMs >= 300, JSON.stringify(cues));
    assert.ok(cue.inMs >= (cues[i - 1]?.outMs ?? 0), JSON.stringify(cues));
    assert.ok(cue.outMs <= TOTAL);
  });
}

test('a new line lands at the playhead and the voices take turns', () => {
  let cues = addCue([], 1040, TOTAL);
  assert.deepEqual(cues, [line('A', 1000, 3500)]);
  cues = addCue(cues, 2000, TOTAL);
  assert.deepEqual(cues[1], line('B', 3500, 6000), 'after the line it is in');
  cues = addCue(cues, 0, TOTAL);
  assert.deepEqual(cues[0], line('A', 0, 1000), 'squeezed before the first');
  assertTidy(cues);
});

test('no line is added where nothing fits', () => {
  assert.equal(roomFor([], TOTAL - 100, TOTAL), null);
  const full = [line('A', 0, 5000), line('B', 5000, TOTAL)];
  assert.equal(addCue(full, 4000, TOTAL), full);
  const many = Array.from({ length: OWN_MAX_CUES }, (_, i) =>
    line('A', i * 400, i * 400 + 300)
  );
  assert.equal(roomFor(many, 100_000, 120_000), null);
});

test('changing a time can never overlap a neighbour or flip a line', () => {
  const cues = [
    line('A', 0, 2000),
    line('B', 3000, 5000),
    line('A', 6000, 8000),
  ];
  for (const edge of ['inMs', 'outMs'] as const)
    for (const ms of [-500, 0, 2500, 3100, 4900, 5500, 7000, 99_999])
      for (const i of [0, 1, 2])
        assertTidy(retimeCue(cues, i, edge, ms, TOTAL));
  assert.equal(retimeCue(cues, 1, 'outMs', 5500, TOTAL)[1].outMs, 5500);
  assert.equal(cues[1].outMs, 5000, 'the original is untouched');
});
