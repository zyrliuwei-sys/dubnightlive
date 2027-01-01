/**
 * Builds the clip media in public/clips/<id>/v<version>/ from the manifests in
 * src/content/clips. macOS only: needs Google Chrome, ffmpeg and `say`.
 *
 *   node scripts/clips/build-clips.mjs            # everything
 *   node scripts/clips/build-clips.mjs wrong-planet
 *   node scripts/clips/build-clips.mjs --stills   # contact sheets only
 *
 * Artwork (scenes*.js) and backing audio (synthesised below) are original.
 * The example voices come from macOS system voices: TEST MATERIAL ONLY. Put
 * licensed or self-recorded WAVs at scripts/clips/voices/<id>-<cue index>.wav
 * and they are used instead. See docs/dubbing.md.
 */
import { execFileSync, spawn } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const FPS = 24;
const RATE = 48000;
const CHROME =
  process.env.CHROME_PATH ||
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const args = process.argv.slice(2);
const stills = args.includes('--stills');
const only = args.filter((a) => !a.startsWith('--'));
const clips = readdirSync(path.join(root, 'src/content/clips'))
  .filter((f) => f.endsWith('.json'))
  .map((f) =>
    JSON.parse(readFileSync(path.join(root, 'src/content/clips', f), 'utf8'))
  )
  .filter((clip) => !only.length || only.includes(clip.id));
const tmp = mkdtempSync(path.join(tmpdir(), 'clips-'));
const ffmpeg = (...a) =>
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a]);

/* ------------------------------------------------------------ headless page */
async function openPage() {
  const html = path.join(tmp, 'page.html');
  writeFileSync(
    html,
    `<!doctype html><meta charset="utf-8"><body>${[
      'scenes.js',
      'scenes-more.js',
    ]
      .map(
        (f) => `<script>${readFileSync(path.join(here, f), 'utf8')}</script>`
      )
      .join('')}`
  );
  const profile = path.join(tmp, 'profile');
  const chrome = spawn(
    CHROME,
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      '--no-first-run',
      `file://${html}`,
    ],
    { stdio: 'ignore' }
  );
  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !existsSync(portFile); i++) {
    await new Promise((r) => setTimeout(r, 100));
  }
  await new Promise((r) => setTimeout(r, 400));
  const port = readFileSync(portFile, 'utf8').split('\n')[0];
  const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const ws = new WebSocket(
    pages.find((p) => p.type === 'page').webSocketDebuggerUrl
  );
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const waiting = new Map();
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    waiting.get(msg.id)?.(msg);
    waiting.delete(msg.id);
  };
  const evaluate = (expression) =>
    new Promise((resolve, reject) => {
      waiting.set(++id, (msg) => {
        const error = msg.error || msg.result?.exceptionDetails;
        if (error) reject(new Error(JSON.stringify(error)));
        else resolve(msg.result.result.value);
      });
      ws.send(
        JSON.stringify({
          id,
          method: 'Runtime.evaluate',
          params: { expression, returnByValue: true },
        })
      );
    });
  return {
    evaluate,
    close: () => {
      ws.close();
      chrome.kill();
    },
  };
}

/* ------------------------------------------------------------ audio helpers */
function writeWav(file, samples) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + samples.length * 2, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(RATE, 24);
  buf.writeUInt32LE(RATE * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) =>
    buf.writeInt16LE(
      Math.round(Math.max(-1, Math.min(1, s)) * 32767),
      44 + i * 2
    )
  );
  writeFileSync(file, buf);
}

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
let seed = 7;
const noise = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed / 2147483647) * 2 - 1;
};

/** Add one decaying note. shape: pluck | soft | bell */
function note(out, atMs, midi, lenMs, gain, shape = 'pluck') {
  const start = Math.round((atMs / 1000) * RATE);
  const len = Math.round((lenMs / 1000) * RATE);
  const f = hz(midi);
  for (let i = 0; i < len && start + i < out.length; i++) {
    const s = i / RATE;
    const p = 2 * Math.PI * f * s;
    const attack = Math.min(1, i / (shape === 'soft' ? RATE * 0.25 : 180));
    const tail = Math.min(1, (len - i) / (RATE * 0.04));
    let v;
    if (shape === 'soft') v = Math.sin(p) + 0.3 * Math.sin(p * 1.004);
    else if (shape === 'bell')
      v = (Math.sin(p) + 0.45 * Math.sin(p * 2.76)) * Math.exp(-s * 4);
    else
      v =
        (Math.sin(p) + 0.4 * Math.sin(2 * p) + 0.16 * Math.sin(3 * p)) *
        Math.exp(-s * 6);
    out[start + i] += v * gain * attack * tail;
  }
}
function burst(out, atMs, lenMs, gain, smooth = 0.5) {
  const start = Math.round((atMs / 1000) * RATE);
  const len = Math.round((lenMs / 1000) * RATE);
  let last = 0;
  for (let i = 0; i < len && start + i < out.length; i++) {
    last = last * smooth + noise() * (1 - smooth);
    out[start + i] += last * gain * (1 - i / len) ** 2;
  }
}

/**
 * A short looping tune: a bass note every `bar` steps, a melody over it and an
 * optional off-beat tick. `hits` are [ms, length, gain, smooth] noise bursts.
 */
const tune =
  ({
    step,
    bass,
    lead,
    bar = 4,
    shape = 'pluck',
    gain = 0.07,
    tick,
    hits = [],
  }) =>
  (out, ms) => {
    for (let i = 0; i * step < ms - 900; i++) {
      const at = i * step;
      if (i % bar === 0)
        note(out, at, bass[(i / bar) % bass.length], step * bar * 0.9, 0.15);
      const n = lead[i % lead.length];
      if (n) note(out, at, n, step * 1.5, gain, shape);
      if (tick && i % 2) burst(out, at, 36, tick, 0.1);
    }
    for (const [at, len, g, smooth] of hits) burst(out, at, len, g, smooth);
    note(out, ms - 820, bass[0] + 12, 780, 0.15);
    note(out, ms - 820, bass[0] + 24, 780, 0.07);
  };
const _ = 0;

const SCORES = {
  'haunted-rental': tune({
    step: 380,
    bass: [38, 37, 36, 33],
    shape: 'bell',
    gain: 0.055,
    lead: [62, _, 65, 69, _, 68, 65, _, 61, _, 64, 67, _, 65, 62, _],
    hits: [
      [0, 1600, 0.12, 0.96],
      [3250, 700, 0.1, 0.95],
      [11800, 1500, 0.12, 0.96],
    ],
  }),
  'vampire-dentist': tune({
    step: 300,
    bass: [45, 41, 38, 40],
    tick: 0.03,
    lead: [69, 72, 76, _, 65, 69, 72, _, 62, 65, 69, _, 64, 68, 71, _],
    hits: [
      [3150, 420, 0.06, 0.2],
      [8700, 420, 0.06, 0.2],
    ],
  }),
  'dragon-delivery': tune({
    step: 260,
    bass: [43, 43, 48, 50],
    bar: 6,
    tick: 0.035,
    lead: [
      67,
      _,
      71,
      74,
      _,
      71,
      67,
      _,
      71,
      74,
      76,
      74,
      72,
      _,
      76,
      79,
      _,
      76,
      74,
      _,
      78,
      81,
      78,
      74,
    ],
    hits: [
      [3250, 620, 0.16, 0.93],
      [9050, 620, 0.16, 0.93],
    ],
  }),
  'fish-therapy': tune({
    step: 420,
    bass: [48, 45, 41, 43],
    shape: 'bell',
    gain: 0.05,
    lead: [72, 76, _, 79, 69, 72, _, 76, 65, 69, _, 72, 67, 71, _, 74],
    hits: [
      [200, 130, 0.1, 0.9],
      [420, 110, 0.09, 0.88],
      [3500, 140, 0.1, 0.9],
      [6900, 120, 0.1, 0.9],
      [7080, 100, 0.08, 0.88],
    ],
  }),
  'not-a-robot': tune({
    step: 220,
    bass: [40, 40, 43, 45],
    bar: 4,
    tick: 0.045,
    lead: [64, 64, _, 71, 64, 64, _, 67, 69, _, 67, _, 64, _, 62, _],
    hits: [
      [3100, 120, 0.08, 0.3],
      [3260, 90, 0.08, 0.3],
      [9000, 120, 0.08, 0.3],
    ],
  }),
  'fridge-heatwave': tune({
    step: 320,
    bass: [41, 46, 43, 48],
    gain: 0.065,
    lead: [65, _, 69, 72, 70, _, 74, 77, 67, _, 70, 74, 72, _, 76, 79],
    hits: [
      [0, 13200, 0.022, 0.97],
      [9750, 90, 0.14, 0.5],
      [9900, 90, 0.12, 0.5],
    ],
  }),
  'pigeon-elevator': tune({
    step: 290,
    bass: [48, 45, 50, 43],
    gain: 0.06,
    tick: 0.02,
    lead: [76, _, 72, 74, _, 71, 69, _, 77, _, 74, 76, _, 74, 71, _],
    hits: [[3000, 260, 0.06, 0.6]],
  }),
  'campfire-bear': (out, ms) => {
    tune({
      step: 480,
      bass: [40, 38, 36, 35],
      gain: 0.065,
      lead: [64, 67, 71, _, 62, 66, 69, _, 60, 64, 67, _, 59, 63, 66, _],
    })(out, ms);
    // crackle
    for (let at = 120, i = 0; at < ms - 500; at += 150 + ((i++ * 97) % 330))
      burst(out, at, 26, 0.08 + (i % 3) * 0.03, 0.35);
  },
  'grandma-password': tune({
    step: 340,
    bass: [43, 48, 45, 50],
    bar: 3,
    gain: 0.07,
    lead: [71, 74, 79, 72, 76, 79, 69, 72, 76, 74, 78, 81],
    hits: [
      [2600, 50, 0.1, 0.3],
      [2760, 50, 0.1, 0.3],
      [2900, 50, 0.1, 0.3],
    ],
  }),
  'rude-computer': (out, ms) => {
    for (let t = 0; t < ms - 1500; t += 3600)
      for (const n of [38, 45, 50, 53])
        note(
          out,
          t,
          n + ((t / 3600) % 2 ? 3 : 0),
          Math.min(4000, ms - t),
          0.045,
          'soft'
        );
    for (let i = 0; i * 600 < ms - 1000; i++)
      note(out, i * 600, [74, 69, 77, 72][i % 4], 600, 0.03, 'bell');
    burst(out, 0, ms - 300, 0.03, 0.985);
    note(out, 3050, 86, 260, 0.07, 'bell');
    note(out, 8900, 86, 260, 0.07, 'bell');
    note(out, ms - 820, 50, 780, 0.14);
  },
  'pirate-parrot': tune({
    step: 250,
    bass: [45, 45, 43, 40],
    bar: 6,
    tick: 0.03,
    lead: [
      69,
      _,
      71,
      72,
      _,
      74,
      76,
      _,
      72,
      69,
      _,
      69,
      67,
      _,
      69,
      71,
      _,
      67,
      64,
      _,
      67,
      69,
      _,
      _,
    ],
    hits: [
      [0, 2600, 0.07, 0.95],
      [5200, 2600, 0.07, 0.95],
      [10200, 2600, 0.07, 0.95],
    ],
  }),
  'speeding-snail': tune({
    step: 360,
    bass: [48, 43, 45, 41],
    gain: 0.07,
    lead: [72, _, 67, _, 76, 74, 72, _, 69, _, 72, _, 77, 76, 74, _],
    hits: [[150, 700, 0.07, 0.7]],
  }),
  'missing-pizza'(out, ms) {
    // tiptoe bass in C minor with off-beat ticks
    const line = [36, 39, 43, 42, 41, 39, 38, 35];
    for (let i = 0; i * 400 < ms - 700; i++) {
      note(out, i * 400, line[i % 8] + 12, 420, 0.17);
      if (i % 2) burst(out, i * 400, 38, 0.05, 0.1);
      if (i % 8 === 5) note(out, i * 400 + 200, 67, 600, 0.035, 'bell');
    }
    // crunching
    for (let t = 7000; t < 10600; t += 345) burst(out, t, 95, 0.17, 0.55);
    note(out, ms - 800, 48, 760, 0.2);
    note(out, ms - 800, 60, 760, 0.1);
  },
  'still-on-mute'(out, ms) {
    const chords = [
      [60, 64, 67],
      [57, 60, 64],
      [62, 65, 69],
      [55, 59, 62],
    ];
    for (let i = 0; i * 300 < ms - 600; i++) {
      const ch = chords[Math.floor(i / 8) % 4];
      note(out, i * 300, ch[i % 3] + (i % 4 === 3 ? 12 : 0), 320, 0.075);
      if (i % 4 === 0) note(out, i * 300, ch[0] - 12, 550, 0.14);
    }
    note(out, 80, 76, 300, 0.1, 'bell');
    note(out, 230, 83, 420, 0.1, 'bell');
    for (const t of [3080, 6180, 8830]) burst(out, t, 220, 0.06, 0.85);
    note(out, ms - 560, 72, 540, 0.12, 'bell');
  },
  'wrong-planet'(out, ms) {
    for (let t = 0; t < ms - 1500; t += 4000) {
      const len = Math.min(4400, ms - t);
      const up = (t / 4000) % 2 ? 2 : 0;
      for (const n of [41, 48, 53, 56])
        note(out, t, n + up, len, 0.045, 'soft');
    }
    const arp = [65, 68, 72, 77, 75, 72];
    for (let i = 0; i * 500 < ms - 900; i++)
      note(out, i * 500 + 250, arp[i % 6], 700, 0.04, 'bell');
    burst(out, 0, 900, 0.16, 0.93);
    burst(out, 11150, 110, 0.18, 0.7); // ticket torn off
    burst(out, 11290, 150, 0.13, 0.4);
    note(out, ms - 900, 53, 880, 0.15);
  },
};

const VOICES = {
  'haunted-rental': { A: 'Samantha', B: 'Whisper' },
  'vampire-dentist': { A: 'Tessa', B: 'Daniel' },
  'dragon-delivery': { A: 'Rishi', B: 'Ralph' },
  'fish-therapy': { A: 'Junior', B: 'Moira' },
  'not-a-robot': { A: 'Karen', B: 'Zarvox' },
  'fridge-heatwave': { A: 'Junior', B: 'Fred' },
  'pigeon-elevator': { A: 'Samantha', B: 'Albert' },
  'campfire-bear': { A: 'Daniel', B: 'Ralph' },
  'grandma-password': { A: 'Aman', B: 'Kathy' },
  'rude-computer': { A: 'Daniel', B: 'Trinoids' },
  'pirate-parrot': { A: 'Ralph', B: 'Superstar' },
  'speeding-snail': { A: 'Tara', B: 'Fred' },
  'missing-pizza': { A: 'Daniel', B: 'Fred' },
  'still-on-mute': { A: 'Samantha', B: 'Ralph' },
  'wrong-planet': { A: 'Karen', B: 'Zarvox' },
};

function seconds(file) {
  return Number(
    execFileSync('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'csv=p=0',
      file,
    ]).toString()
  );
}

/** One WAV per cue, sped up only if it would overrun its window. */
function buildVoices(clip) {
  return clip.cues.map((cue, i) => {
    const own = path.join(here, 'voices', `${clip.id}-${i}.wav`);
    let src = own;
    if (!existsSync(own)) {
      src = path.join(tmp, `${clip.id}-${i}.aiff`);
      execFileSync('say', [
        '-v',
        VOICES[clip.id][cue.role],
        '-o',
        src,
        cue.text,
      ]);
    }
    const wav = path.join(tmp, `${clip.id}-${i}.wav`);
    const trim =
      'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse';
    ffmpeg('-i', src, '-af', trim, '-ar', `${RATE}`, '-ac', '1', wav);
    const tempo = Math.max(1, seconds(wav) / ((cue.outMs - cue.inMs) / 1000));
    console.log(`  voice ${i} "${cue.text}" tempo x${tempo.toFixed(2)}`);
    return { wav, tempo, inMs: cue.inMs };
  });
}

/* -------------------------------------------------------------------- build */
const page = await openPage();
try {
  for (const clip of clips) {
    console.log(clip.id);
    const json = JSON.stringify(clip);
    if (stills) {
      const n = 12;
      for (let i = 0; i < n; i++) {
        const b64 = await page.evaluate(
          `renderFrame(${json}, ${Math.round(((i + 0.45) / n) * clip.durationMs)})`
        );
        writeFileSync(
          path.join(tmp, `s${String(i).padStart(2, '0')}.jpg`),
          Buffer.from(b64, 'base64')
        );
      }
      const out = path.join(
        process.env.STILLS_DIR || tmpdir(),
        `${clip.id}.jpg`
      );
      ffmpeg(
        '-i',
        path.join(tmp, 's%02d.jpg'),
        '-vf',
        'scale=640:-1,tile=3x4',
        '-frames:v',
        '1',
        out
      );
      console.log(`  ${out}`);
      continue;
    }

    const dir = path.join(root, 'public/clips', clip.id, `v${clip.version}`);
    mkdirSync(dir, { recursive: true });
    const dur = String(clip.durationMs / 1000);
    const video = path.join(dir, clip.video);

    const enc = spawn(
      'ffmpeg',
      [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-c:v',
        'mjpeg',
        '-framerate',
        `${FPS}`,
        '-i',
        '-',
        '-an',
        '-c:v',
        'libx264',
        '-profile:v',
        'main',
        '-pix_fmt',
        'yuv420p',
        // No B-frames: first packet starts exactly at zero, which keeps the
        // in-browser remux trivially aligned.
        '-bf',
        '0',
        '-g',
        `${FPS * 2}`,
        '-crf',
        '23',
        '-preset',
        'slow',
        '-vf',
        'scale=out_color_matrix=bt709:out_range=tv',
        '-colorspace',
        'bt709',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        '-movflags',
        '+faststart',
        video,
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] }
    );
    const done = new Promise((resolve, reject) =>
      enc.on('exit', (code) =>
        code ? reject(new Error(`ffmpeg ${code}`)) : resolve()
      )
    );
    const frames = Math.round((clip.durationMs / 1000) * FPS);
    for (let i = 0; i < frames; i++) {
      const b64 = await page.evaluate(
        `renderFrame(${json}, ${((i * 1000) / FPS).toFixed(2)})`
      );
      if (!enc.stdin.write(Buffer.from(b64, 'base64')))
        await new Promise((r) => enc.stdin.once('drain', r));
    }
    enc.stdin.end();
    await done;

    const poster = await page.evaluate(
      `renderFrame(${json}, ${clip.cues[0].inMs + 700}, 'image/webp', 0.86)`
    );
    writeFileSync(path.join(dir, clip.poster), Buffer.from(poster, 'base64'));

    const score = new Float32Array((clip.durationMs / 1000) * RATE);
    SCORES[clip.id](score, clip.durationMs);
    const backingWav = path.join(tmp, `${clip.id}-backing.wav`);
    writeWav(backingWav, score);
    ffmpeg(
      '-i',
      backingWav,
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-ac',
      '2',
      '-t',
      dur,
      '-movflags',
      '+faststart',
      path.join(dir, clip.backing)
    );

    const voices = buildVoices(clip);
    const filters = voices.map(
      (v, i) =>
        `[${i + 2}:a]atempo=${v.tempo.toFixed(4)},loudnorm=I=-17:TP=-2,aresample=${RATE},adelay=${v.inMs}:all=1[v${i}]`
    );
    ffmpeg(
      '-i',
      video,
      '-i',
      backingWav,
      ...voices.flatMap((v) => ['-i', v.wav]),
      '-filter_complex',
      `${filters.join(';')};[1:a]volume=0.8[bg];[bg]${voices.map((_, i) => `[v${i}]`).join('')}amix=inputs=${voices.length + 1}:normalize=0,apad,atrim=0:${dur},alimiter=limit=0.95[mix]`,
      '-map',
      '0:v',
      '-map',
      '[mix]',
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-t',
      dur,
      '-movflags',
      '+faststart',
      path.join(dir, clip.sample)
    );

    if (clip.id === 'missing-pizza') {
      // "No voices yet" version for the before/after demo on the homepage.
      ffmpeg(
        '-i',
        video,
        '-i',
        backingWav,
        '-map',
        '0:v',
        '-map',
        '1:a',
        '-c:v',
        'copy',
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        '-t',
        dur,
        '-movflags',
        '+faststart',
        path.join(dir, 'clean.mp4')
      );
    }
  }
} finally {
  page.close();
  await new Promise((r) => setTimeout(r, 500));
  rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
}
