/**
 * Renders the share card, app icons and brand board from the HTML beside this
 * file. Run `pnpm brand:build` after changing them. macOS with Chrome and ffmpeg.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '../..');
const CHROME =
  process.env.CHROME_PATH ||
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const tmp = mkdtempSync(path.join(tmpdir(), 'brand-'));

const shots = [
  ['share-card.html', 1200, 630, 'public/imgs/share-card.jpg'],
  ['icon.html', 512, 512, 'public/icon-512.png'],
  ['board.html', 1600, 2260, 'docs/brand/brand-board.png'],
];
try {
  for (const [page, width, height, out] of shots) {
    const png = path.join(tmp, 'shot.png');
    execFileSync(
      CHROME,
      [
        '--headless=new',
        '--allow-file-access-from-files',
        `--user-data-dir=${path.join(tmp, 'profile')}`,
        '--no-first-run',
        '--hide-scrollbars',
        '--virtual-time-budget=3000',
        `--window-size=${width},${height}`,
        `--screenshot=${png}`,
        `file://${path.join(here, page)}`,
      ],
      { stdio: 'ignore', timeout: 40000 }
    );
    const quality = out.endsWith('.jpg') ? ['-q:v', '3'] : [];
    execFileSync('ffmpeg', [
      '-loglevel',
      'error',
      '-y',
      '-i',
      png,
      ...quality,
      path.join(root, out),
    ]);
  }
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    '-i',
    path.join(root, 'public/icon-512.png'),
    '-vf',
    'scale=180:180:flags=lanczos',
    path.join(root, 'public/apple-touch-icon.png'),
  ]);
} finally {
  rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
}
