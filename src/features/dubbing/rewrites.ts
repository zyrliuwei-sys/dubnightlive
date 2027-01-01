import type { Clip } from './clips';

/*
 * Lines the player wrote over the script, one slot per cue, empty where the
 * original stands. They live in the tab only and are never sent anywhere.
 */
export type Rewrites = string[];

const key = (clip: Clip) => `script-${clip.id}`;

/** About as many letters as anyone can say, or read, in the time of the cue. */
export const lineLimit = (cue: Clip['cues'][number]) =>
  Math.round(((cue.outMs - cue.inMs) / 1000) * 16);

export function readRewrites(clip: Clip): Rewrites {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(key(clip)) ?? '');
    if (Array.isArray(saved))
      return clip.cues.map((cue, i) =>
        typeof saved[i] === 'string' ? saved[i].slice(0, lineLimit(cue)) : ''
      );
  } catch {
    // nothing saved, or storage blocked: the original script
  }
  return clip.cues.map(() => '');
}

export function saveRewrites(clip: Clip, lines: Rewrites) {
  try {
    sessionStorage.setItem(key(clip), JSON.stringify(lines));
  } catch {
    // storage blocked: the lines last until the page closes
  }
}

/** The clip with the player's words in place of the originals. Same timing. */
export function rewrite(clip: Clip, lines: Rewrites): Clip {
  return {
    ...clip,
    cues: clip.cues.map((cue, i) => {
      const text = lines[i]?.trim();
      return text ? { ...cue, text, rewritten: true } : cue;
    }),
  };
}
